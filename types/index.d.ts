export type Fill = { percent: number; tokens: number; window: number; isKnown: boolean }

// The `/yippee demo` run: while it runs, the backdrop shows `percent` instead
// of the real fill. Once it ends he stays down (`isLanded`) until `/yippee reset`.
export type Demo = { isRunning: boolean; percent: number; isLanded: boolean }

declare module 'claude-code' {
  interface PluginState {
    'long-way-down': { fill: Shaped<Fill>; demo: Shaped<Demo> }
  }
}
