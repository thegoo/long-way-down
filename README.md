<img src=".claude-plugin/icon.png" alt="Long Way Down icon: a pixel-art villain falling past a lit office tower at night" width="160" align="right">

# Long Way Down

An NES-style Christmas-night backdrop for the Claude Code desktop app. A villain
in a sharp suit falls from the top of an office tower, and how far he has fallen
tracks how full your context window is: near empty, he has just let go of the
ledge; near full, he is about to hit the street.

![The backdrop at 70% context: the villain falls past the lit tower toward the street, where a beat cop stands by the plaza tree](docs/backdrop.png)

*The backdrop at 70% context, rendered at 1280×800. The helicopter and smashed windows are drawn live by a shader in the app, so they don't appear in this still.*

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install long-way-down --marketplace thegoo/long-way-down
```

Answer `y` to add the marketplace, then pick a scope.

From a shell:

```
claude plugin install long-way-down --marketplace thegoo/long-way-down
```

In the desktop app: click **+** next to the prompt box, then **Plugins**, **Add
marketplace** with `thegoo/long-way-down`, then **Add plugin**.

The backdrop draws in the desktop and mobile apps; the terminal shows no
backdrop.

A session shows one theme at a time. If you pick a built-in theme with
`/custom-theme`, it replaces this one each turn: run `/custom-theme off`, then
`/yippee on`.

## What it does

- **The fall.** His height follows the square of your context fill, so he drops
  slowly at first and faster as the window fills. He tumbles through a
  four-frame cycle on the way down.
- **The landing.** At 100% (or at the end of the demo) he lies dazed in the
  snow, a few steps from a beat cop who is on his radio and working through a
  snack cake.
- **Click to smash.** Click any office window on the tower to smash it.
- **Merge and the doors blow.** When Claude merges (a `git merge` or
  `gh pr merge` that succeeds, or a GitHub connector's merge tool), or you say
  it merged in a short message like "merged" or "PR is merged", the lobby doors
  explode. They stay blown out, smoking, until `/yippee reset`.
- **The helicopter.** Hovering over the left side of the chat area. Move the
  pointer over it and it spins.
- **The city.** A party on the top floor, parallax skyline, falling snow, and a
  lit plaza tree.

## Commands

| Command | What it does |
| --- | --- |
| `/yippee` | Shows how full the context window is |
| `/yippee on` | Puts the Long Way Down look back after another theme replaced it |
| `/yippee demo` | Plays the whole fall in 20 seconds; he stays down when he lands |
| `/yippee boom` | Blows the lobby doors out, no merge needed |
| `/yippee reset` | Stands him back up at your real context fill and rebuilds the doors |

## The NES rules it keeps

The art is drawn to the hardware's limits and checked by `review/render.ts`:

- a 256x240 frame, scaled up with crisp edges
- only colors from the NES master palette
- one universal background color and four 3-color background palettes, one
  palette per 16x16 area, at every parallax offset
- under 256 unique 8x8 background tiles
- the door blast drawn in the tower's own background colors, as NES games
  swapped background tiles for explosions, and checked at every frame
- sprites built from 8x8 tiles, each with at most 3 colors plus transparent,
  across the hardware's four sprite palettes; upside-down frames use the NES's
  hardware flips

Reduced Motion is respected: the scene holds still.

## Working on it

The art lives in `hooks/art/` as character grids and painters. To re-render the
review PNGs and rerun the NES checks:

```
cd review && node --experimental-strip-types --import ./resolve.mjs render.ts
```

The helicopter is drawn by the shader in `hooks/fx.ts`, which can import
nothing, so its sprite table is generated from `hooks/art/sprites.ts`:

```
cd review && node --experimental-strip-types --import ./resolve.mjs heli-table.ts
```

All characters, buildings and art are original.

## License

MIT
