# 多端外壳与 MIDI 接入规划

> 目标：保持 Web 版继续部署 GitHub Pages，同时增加 Capacitor（iOS / Android）与 uni-app x 两个原生外壳，让 iPad / 安卓平板通过 USB-C 或蓝牙连接罗兰 FP-40，在真实琴键上完成判音练习。
> 最近更新：2026-12-02
> 说明：本文是执行清单。设备验收由用户在真机上完成；代码阶段只保证 Web 构建不回归、原生壳工程结构完整、接口可对接。

---

## 一、最终目录结构

```text
piano-lab/
├─ pnpm-workspace.yaml            # apps/* + packages/*，保留 allowBuilds
├─ package.json                   # 根脚本：build / dev / lint / midi:*
├─ apps/
│  ├─ web/                        # 原 Vue 3 + Vite 项目整体迁入
│  │  ├─ src/
│  │  ├─ index.html
│  │  ├─ vite.config.ts           # base: './' 不变
│  │  ├─ tsconfig.json
│  │  └─ package.json              # name: @piano-lab/web
│  ├─ capacitor/                  # Capacitor 壳（iOS + Android）
│  │  ├─ capacitor.config.ts      # webDir: '../web/dist'
│  │  ├─ ios/
│  │  ├─ android/
│  │  └─ package.json              # name: @piano-lab/capacitor
│  └─ uniappx/                    # uni-app x 壳（uvue + web-view + UTS 插件）
│     ├─ pages/
│     ├─ hybrid/                  # web-view 加载的本地 H5 产物
│     ├─ uni_modules/
│     │  └─ piano-midi/           # UTS 原生 MIDI 插件
│     ├─ pages.json
│     ├─ manifest.json
│     ├─ App.uvue
│     └─ main.ts
├─ packages/
│  ├─ midi-contract/              # 统一 TS 类型与接口
│  ├─ platform-adapters/          # web / capacitor / uniappx 适配器
│  │  └─ src/
│  │     ├─ web.ts
│  │     ├─ capacitor.ts
│  │     ├─ uniappx.ts
│  │     └─ index.ts
│  └─ midi-native/                 # 可复用的 Swift / Kotlin 原生源码
│     ├─ ios/PianoMidi.swift
│     └─ android/PianoMidi.kt
└─ .github/workflows/deploy.yml
```

## 二、技术决策

| 决策 | 结论 | 理由 |
| --- | --- | --- |
| 包管理 | pnpm + workspace | 原本已用 pnpm，只为新增壳包增加 workspace 声明 |
| Web 构建 | 保持 Vite + `base: './'` + hash 路由 | GitHub Pages 子目录部署不受影响 |
| 三端共用代码 | 只有 `apps/web/dist` 是唯一产物 | 避免 Web、Capacitor、uni-app x 三份页面版本漂移 |
| MIDI 接入方式 | 统一事件契约 + 各端适配器 | Web 页面不感知运行平台 |
| Capacitor iOS MIDI | 自写插件 `PianoMidiPlugin.swift` | 直接调 CoreMIDI，避免第三方包在镜像源缺失；源码可复用 |
| Capacitor Android MIDI | 自写插件 `PianoMidiPlugin.kt` | `android.media.midi.MidiManager`；需 USB OTG / BLE |
| uni-app x MIDI | UTS 插件，分平台调 CoreMIDI / MidiManager / ArkTS MIDI | web-view 内页面通过 evalJS / postMessage 桥接 |
| 原生源码复用 | `packages/midi-native/` 放 Swift / Kotlin 源文件 | Capacitor 插件和 UTS 插件都包同一份源码 |

## 三、MIDI 契约

`packages/midi-contract/src/index.ts` 定义：

```ts
export type MidiNote = {
  note: number       // 0-127，MIDI note number，60 = C4
  velocity: number   // 0-127，0 通常表示 Note Off
  type: 'noteon' | 'noteoff'
  timestamp: number  // 原生层时间戳（毫秒），用于判音而非到达时刻
  device?: string
}

export type MidiStatus = 'unsupported' | 'idle' | 'ready' | 'connected' | 'error'

export interface MidiSource {
  status(): MidiStatus
  devices(): Promise<string[]>
  start(): Promise<void>
  stop(): Promise<void>
  onNote(cb: (event: MidiNote) => void): () => void
  onStatus(cb: (status: MidiStatus) => void): () => void
}
```

Web 端只依赖 `MidiSource`。运行时通过 `packages/platform-adapters` 选择实现：

- 浏览器：Web MIDI API（桌面 Chrome 可用）
- Capacitor：自写 `PianoMidi` 插件（iOS / Android 同一 JS 接口）
- uni-app x：UTS 插件经 web-view 桥注入 `window.__PIANO_MIDI__`

为了最大程度复用现有练习页，Web 适配层在 Note On 时找到当前页面里对应的 `button[data-midi="N"]` 并触发点击。所有练习页的 88 键都带 `data-midi`，判音逻辑无需逐页改写。（Note On 且 velocity 为 0 视为 Note Off，不触发答题。）

## 四、分阶段执行

### 阶段 0 · monorepo 迁移

- 新建 `apps/web/`，把现有 `src/`、`index.html`、`vite.config.ts`、`tsconfig.json`、`package.json` 迁入。
- `pnpm-workspace.yaml` 增加 `packages` 字段。
- 根 `package.json` 增加 `build` 脚本代理到 `@piano-lab/web`，保持 `pnpm build` 习惯。
- `.github/workflows/deploy.yml`：artifact 路径 `dist` → `apps/web/dist`；构建命令可继续用 `pnpm build`。
- 验收：push 后 GitHub Pages 仍可访问，路由与资源路径不变。

### 阶段 1 · MIDI 契约与适配器

- 新建 `packages/midi-contract`、`packages/platform-adapters`。
- 实现浏览器 Web MIDI 适配器（仅作桌面增强）。
- 实现「MIDI → 合成键盘事件」映射层，映射表与现有各页按键约定一致。
- Web 应用启动时探测 `window.__PIANO_MIDI__`，有则优先使用原生适配。
- 验收：桌面 Chrome 构建无回归；无 MIDI 设备时所有练习页仍可用鼠标/键盘作答。

### 阶段 2 · Capacitor iOS 壳

- 新建 `apps/capacitor/`，`webDir` 指向 `../web/dist`。
- `npx cap add ios` 生成 Xcode 工程（代码阶段只提交工程配置，不执行 Xcode 构建）。
- 接入自写 `PianoMidi` 插件（Swift 源码在 `apps/capacitor/plugins/ios/`），把 `commandReceive` 事件转成契约里的 `MidiNote`。
- 在 WKWebView 加载前注入 `window.__PIANO_MIDI__` 适配器。
- 验收（用户设备）：iPad + FP-40 USB-C，弹 C4 认音页高亮 C4。

### 阶段 3 · Capacitor Android 壳

- `npx cap add android` 生成 Android Studio 工程。
- 自写 Capacitor Android 插件：`MidiManager` 发现设备、`openInputPort`、`MidiReceiver.onSend` 解析 Note On/Off，并带原生时间戳。
- 清单声明 `android.software.midi` 可选特性；USB OTG 与 BLE MIDI 两条路径都要支持。
- 验收（用户设备）：安卓平板 USB-C / BLE 连接 FP-40，音符能进练习页。

### 阶段 4 · uni-app x 壳

- 新建 `apps/uniappx/`，一个 uvue 页面承载 `web-view`。
- `hybrid/` 放 Web 构建产物；页面加载本地 H5。
- `uni_modules/piano-midi` UTS 插件：iOS 调 CoreMIDI，Android 调 MidiManager，鸿蒙后续补 ArkTS 实现。
- 原生 → 网页：`webviewContext.evalJS()` 调用 `window.__PIANO_MIDI_NOTE__`。
- 网页 → 原生：H5 内引入 `uni.webview.1.5.5.js`，用 `uni.webView.postMessage()` 回传连接状态/配置。
- 验收（用户设备）：uni-app x 打包 App 后，同一份 H5 能判音；长稳测试关注 postMessage 延迟累积。

### 阶段 5 · 文档与收尾

- 同步 `docs/功能路线图.md` 的 MIDI 状态。
- 补充设备验收清单与常见问题。
- 不执行 lint / build / 格式化校验，由用户自行验证或提交前按要求跑 `pnpm build`。

## 五、设备验收清单（用户侧）

| 设备 | 验收动作 | 通过标准 |
| --- | --- | --- |
| iPad + FP-40（USB-C） | 打开 Capacitor iOS App，弹认音页题目 | 琴键高亮、判定结果与所弹一致 |
| iPad + FP-40（BLE MIDI） | 蓝牙配对后重复上面动作 | 断线重连后仍能识别 |
| 安卓平板 + FP-40（USB-C OTG） | 打开 Capacitor Android App | 系统 MIDI 列表出现 FP-40，音符能进页面 |
| 安卓平板 + FP-40（BLE） | 蓝牙 MIDI 连接 | 同上 |
| uni-app x iOS/Android 包 | 分别打开壳 App | 页面与 Web 版一致，MIDI 判音可用 |
| 长时间运行 | 连续弹奏 30 分钟以上 | 无明显延迟累积、无内存持续增长 |

## 六、风险与约束

- 本机没有 Xcode / Android SDK / 鸿蒙环境，原生工程只能保证结构与源码完整，不能在本机打包验证。
- Android 机型 MIDI 支持不一致，需真机矩阵；部分设备可能只支持 USB OTG 不支持 BLE MIDI。
- uni-app x 的 `web-view` 本地 H5 目录，官方文档在 `hybrid/` 与 `static/` 两处口径不完全一致，以真机实测为准。
- 三端共用同一份 `dist`，任何页面改动都要先重建 Web 再 `cap sync` / 复制进 `hybrid/`。
- Apple Developer 账号、签名证书、TestFlight 配置由用户在真机阶段准备。
