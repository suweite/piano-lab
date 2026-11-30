---
name: git-commit
description: 按 Conventional Commits 规范分析工作区改动、生成提交信息并执行 git commit。当用户要求提交代码、生成 commit message、执行 git commit 或整理提交记录时使用本 skill。
agent_created: true
---

# Git Commit（Conventional Commits）

## 概述

将当前工作区改动整理成符合 Conventional Commits 规范的原子提交：先审查改动与暂存内容，再生成类型化提交信息，确认后提交。适用于本项目及同类前端项目的日常提交。

## 触发场景

- "提交一下" / "帮我 commit" / "生成提交信息"
- "按规范提交这次改动" / "把当前改动提交上去"
- 需要把多文件改动整理成一条或数条结构清晰的提交

## 工作流

### 1. 审查改动

按顺序执行，掌握全貌后再决定提交内容：

```bash
git status --short
git diff --stat
git diff
git diff --cached
```

- 区分已暂存与未暂存改动；默认提交全部相关改动，但若改动明显属于多个独立主题，先向用户确认是否拆成多次提交。
- 检查是否包含 `.env`、`node_modules/`、`dist/`、密钥或凭据；发现则停止并告知用户。
- 非 git 仓库时直接说明，不要执行 `git init`（除非用户明确要求）。

### 2. 生成提交信息

采用格式：

```
<type>(<scope>): <subject>

<body>

<footer>
```

- `type` 与 `scope` 用英文小写，`subject` 用中文、祈使句、不加句号，尽量控制在 72 字符内。
- `scope` 可选，优先用模块名（如 `notes`、`progress`、`router`、`docs`）；跨模块改动可省略。
- 破坏性变更在 `type` 后加 `!`，并在 footer 写 `BREAKING CHANGE: <说明>`。
- 存在多处独立改动时拆成多次提交，每次只做一件事。

### 3. 确认并提交

- 提交前展示计划提交的文件列表与完整 commit message，等待用户确认。
- 使用 heredoc 提交多行信息（Git Bash 环境），避免引号转义问题：

```bash
git commit -m "$(cat <<'EOF'
feat(notes): 增加含升降号的认音练习

支持黑键音符出题，并在答对后播放正确音。

EOF
)"
```

- 单行信息可直接用 `git commit -m "fix(progress): 修复导入时正确率被清零的问题"`。
- 不添加 `--no-verify`，不跳过 hooks；不擅自 `git push`，除非用户明确要求。
- 提交后执行 `git log -1 --oneline` 确认结果，并简要说明提交内容与 hash。

## Type 对照表

| Type | 用途 |
|---|---|
| `feat` | 新增功能 |
| `fix` | 修复缺陷 |
| `docs` | 文档变更 |
| `style` | 格式调整，不影响逻辑（空格、分号、样式） |
| `refactor` | 重构，既不新增功能也不修复缺陷 |
| `perf` | 性能优化 |
| `test` | 增加或修改测试 |
| `build` | 构建系统或依赖变更 |
| `ci` | CI 配置与脚本变更 |
| `chore` | 其他杂项（工具配置、缓存清理） |
| `revert` | 回滚之前的提交 |

## 示例

```text
feat(rhythm): 新增三连音节奏型
fix(staff): 修复 VexFlow 单音符导致的 IncompleteVoice 报错
docs: 新增应用功能清单与开发路线图
refactor(progress): 抽出备份文件解析与校验逻辑
chore: 添加 .gitignore 并忽略工具缓存目录
feat(api)!: 移除进度接口的旧字段

BREAKING CHANGE: 旧字段不再写入，调用方需改用 progress 字段。
```

## 项目约定

- 本项目中文沟通，commit subject 使用中文；type / scope 保持英文小写。
- 按用户偏好，提交前后都不额外执行 lint 或构建校验，除非用户当次明确要求。
- 提交完成后不使用文件预览面板打开变更文件，仅在对话中用文字说明。
