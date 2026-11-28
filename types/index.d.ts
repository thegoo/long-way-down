export type Fill = { percent: number; tokens: number; window: number; isKnown: boolean }

// The `/yippee demo` run: while it runs, the backdrop shows `percent` instead
// of the real fill. Once it ends he stays down (`isLanded`) until `/yippee reset`.
export type Demo = { isRunning: boolean; percent: number; isLanded: boolean }

// The lobby doors: `id` counts blasts, `at` is when the last one went off (ms
// on $.clock), and `settledId` the last blast that has finished playing.
export type Boom = { id: number; at: number; isBlown: boolean; settledId: number }

declare module 'claude-code' {
  interface PluginState {
    'long-way-down': { fill: Shaped<Fill>; demo: Shaped<Demo>; boom: Shaped<Boom> }
  }
}
