import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, SessionContextUsage, ThemeSetArgs, Timer } from 'claude-code'

import type { Boom, Demo, Fill } from '../types'
import { BLAST_SECONDS } from './art/blast'
import { buildScene, sceneKey } from './art/svg'
import { isMergeCommand, isMergeConfirmation, isMergeTool } from './merge'
import { makeColors } from './make-colors.js'

const SCENE = 'long-way-down'

const fill = atom(
  { plugin: 'long-way-down', key: 'fill' } as const,
  { percent: 0, tokens: 0, window: 0, isKnown: false },
  { shape: 'fill-1' },
)

const demo = atom({ plugin: 'long-way-down', key: 'demo' } as const, { isRunning: false, percent: 0, isLanded: false } as Demo, {
  shape: 'demo-2',
})

const boom = atom(
  { plugin: 'long-way-down', key: 'boom' } as const,
  { id: 0, at: 0, isBlown: false, settledId: 0 } as Boom,
  { shape: 'boom-1' },
)

// A merge blows the lobby doors out: the blast plays once, then the doors stay
// blown until /yippee reset. Once the blast has played, a write marks it
// settled, which redraws the scene without it.
const blast = async ($: EngineInterface) => {
  const now = await $.clock.now()
  const b = await update($, boom, v => ({ id: v.id + 1, at: now, isBlown: true, settledId: v.settledId }))
  $.ui.toast('Merged. The lobby doors did not make it.')
  $.clock.after(BLAST_SECONDS * 1000 + 300, () => {
    void update($, boom, v => (v.id === b.id ? { ...v, settledId: b.id } : v))
  })
}

// The demo: the whole fall in DEMO_MS; then he lies on the street until
// `/yippee reset`. Ticks are frequent enough for whole-pixel steps of the fall.
const DEMO_MS = 20_000
const LANDED_AT = 99.5 // a real fill this high lands him too
const TICK_MS = 250
let demoTimer: Timer | undefined

// The last scene handed to the app. A redraw with an unchanged scene returns
// the same source, so the app keeps its frame, and with it any windows smashed
// since, until the villain actually moves a pixel.
let last: { key: string; source: string } | undefined

const toFill = (c: SessionContextUsage): Fill => ({
  percent: c.percent ?? 0,
  tokens: c.tokens ?? 0,
  window: c.window,
  isKnown: c.percent !== undefined,
})

// The app's own colors, tuned to the NES night palette: black and deep navy,
// with NES sky blue, red, green and gold for the roles. Dark mode only.
const { theme, problems } = makeColors({
  label: 'Long Way Down',
  only: 'dark',
  roles: { accent: '#3cbcfc', danger: '#f83800', success: '#00b800', warning: '#f8b800', pro: '#9878f8' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#08080f',
        'surface-1': '#0f0f1c',
        'surface-2': '#141426',
        'surface-3': '#191930',
        'text-primary': '#fcfcfc',
        'text-secondary': '#bcbcbc',
        'text-muted': '#a0a0b0',
      },
    },
  },
})

const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE, glass: { blur: 0, tint: '#000000', opacity: 0.55 } },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))
    if (unpainted !== undefined) $.ui.toast(unpainted)

    const { context } = await $.session.usage()
    await update($, fill, () => toFill(context))
    // A reload or new session drops any timer, so no demo can still be running;
    // a landing from the demo stays.
    await update($, demo, d => ({ isRunning: false, percent: 0, isLanded: d?.isLanded ?? false }))
    // A blast cut off by a reload doesn't replay; blown doors stay blown.
    await update($, boom, v => ({ ...v, settledId: v.id }))
    await $.command.register({
      name: 'yippee',
      description: 'Show how full the context window is; /yippee on restores the look, demo plays the fall, boom blows the doors, reset puts it all back',
    })

    const set = await $.theme.set(LOOK)
    if (!set.isDrawn) $.ui.status(set.reason)

    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('context')) await update($, fill, () => toFill(e.context))

    return next(e)
  })

  on('command.run', { command: 'yippee' }, async ($, e) => {
    const arg = e.args.trim().toLowerCase()
    if (arg === 'reset') {
      demoTimer?.cancel()
      demoTimer = undefined
      await update($, demo, () => ({ isRunning: false, percent: 0, isLanded: false }))
      await update($, boom, v => ({ ...v, isBlown: false, settledId: v.id }))

      return { text: 'Back on his feet, at your real context fill, and the lobby doors are rebuilt.' }
    }
    if (arg === 'on') {
      // Another theme (a /custom-theme pick, say) replaces this look; this puts it back.
      const set = await $.theme.set(LOOK)

      return { text: set.isDrawn ? 'Long Way Down is back on: tower, villain and all.' : `Long Way Down's look is set, but this window doesn't draw themes: ${set.reason}` }
    }
    if (arg === 'boom') {
      await blast($)

      return { text: 'Boom.' }
    }
    if (arg === 'demo') {
      if (demoTimer !== undefined) {
        demoTimer.cancel()
        demoTimer = undefined
        await update($, demo, () => ({ isRunning: false, percent: 0, isLanded: false }))

        return { text: 'Demo stopped. Back to your real context fill.' }
      }
      const start = await $.clock.now()
      await update($, demo, () => ({ isRunning: true, percent: 0, isLanded: false }))
      demoTimer = $.clock.every(TICK_MS, () => {
        void (async () => {
          const elapsed = (await $.clock.now()) - start
          if (elapsed >= DEMO_MS) {
            demoTimer?.cancel()
            demoTimer = undefined
            await update($, demo, () => ({ isRunning: false, percent: 100, isLanded: true }))
            return
          }
          await update($, demo, () => ({ isRunning: true, percent: (elapsed / DEMO_MS) * 100, isLanded: false }))
        })()
      })

      return { text: 'Demo: the full fall in 20 seconds. He stays down when he lands; /yippee reset stands him back up.' }
    }

    const { context } = await $.session.usage()
    const f = toFill(context)
    await update($, fill, () => f)
    if (!f.isKnown) return { text: 'Context fill: not measured yet in this window. He is still up by the roof.' }

    return { text: `Context window: ${f.percent}% full (${f.tokens.toLocaleString()} of ${f.window.toLocaleString()} tokens).` }
  })

  // Claude merging: a git merge or gh pr merge that succeeded (and wasn't
  // already up to date), or a connector's merge tool that answered without error.
  on('tool.call', { tool: 'Bash' }, async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny === undefined && ran.isError !== true && isMergeCommand(e.command)) {
      const out = ran.result?.stdout ?? ''
      if (!/already up to date/i.test(out)) void blast($)
    }

    return ran
  })
  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    if (isMergeTool(e.tool) && ran.deny === undefined && ran.isError !== true) void blast($)

    return ran
  })

  // You saying it merged.
  on('prompt.submit', async ($, e, next) => {
    if (isMergeConfirmation(e.text)) void blast($)

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') return next(e)
    if (e.props.scene !== SCENE) return next(e)

    const { Shader, Svg } = $.ui.resolve(e)
    const f = await read($, fill)
    const d = await read($, demo)
    const percent = d.isRunning ? d.percent : d.isLanded ? 100 : f.percent
    const isLanded = !d.isRunning && (d.isLanded || f.percent >= LANDED_AT)
    const b = await read($, boom)
    const now = await $.clock.now()
    const blastElapsed = b.id > b.settledId ? (now - b.at) / 1000 : undefined
    const doorsKey = !b.isBlown ? 'intact' : blastElapsed === undefined ? 'blown' : `blast-${b.id}`
    const key = sceneKey(percent, isLanded, doorsKey)
    if (last?.key !== key || blastElapsed !== undefined) {
      // Seconds on the clock keep the scene's own animations in phase across redraws.
      last = { key, source: buildScene(percent, now / 1000, isLanded, { isBlown: b.isBlown, blastElapsed }) }
    }

    // The shader over the scene: click-to-smash windows and the helicopter.
    return (
      <Shader module="./fx.ts">
        <Svg
        source={last.source}
        alt={
          isLanded
            ? 'An 8-bit Christmas night: a villain in a suit lies dazed in the snow at the foot of an office tower'
            : `An 8-bit Christmas night: a villain in a suit tumbles from an office tower, ${Math.round(percent)}% of the way to the street`
        }
        isInteractive
        />
      </Shader>
    )
  })
}
