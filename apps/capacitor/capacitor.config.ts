import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.pianolab.app',
  appName: '琴键识谱',
  webDir: '../web/dist',
  loggingBehavior: 'debug',
  ios: {
    contentInset: 'always',
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
  },
}

export default config
