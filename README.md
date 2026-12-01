# Plushpop Cannery

A single-touch mobile arcade incremental game. Lightning brought the plush toys of Plushpop Valley to life, and now they're eating the candy crops. Pop them, vacuum up their fluff, can it, and ship it, then spend your earnings in a big branching skill tree.

Inspired by *Can 'Em All* and the art style of *Battle Bears Gold*. All art, sound and music are generated in code, with no image or audio files.

## Play

Open `index.html` in any modern browser. On a phone, the game is designed for portrait mode.

- **Hold** anywhere to blast toward your finger.
- **Let go** to switch on the vacuum and slurp up fluff.
- Fluff fills the hopper, the press stamps cans, and the truck pays you.
- **Slow start:** the presses and vacuum start slow; upgrades speed them up.
- **Closing time:** when the shift timer runs out, an 8-second countdown starts (the Night Shift upgrade adds more). The blaster and vacuum shut off and the presses only finish what's already in the hopper. Anything left in the hopper or on the field is lost, so time your vacuuming before the whistle.
- Each day the critters get tougher and their fluff gets richer.

### Host it free with GitHub Pages

1. Push this repo to GitHub, with `index.html` at the top level.
2. Go to **Settings → Pages**, set the source to the `main` branch at `/ (root)`, and save.
3. Open `https://<your-username>.github.io/<repo-name>/` on your phone and use **Share → Add to Home Screen** for a full-screen icon.

## Features

- **Story intro:** a short illustrated intro on first launch, which you can replay from the pause menu.
- **R&D skill tree:** 468 single-purchase upgrades across five branches (Blaster, Vacuum, Factory, Critters, Automation), revealed as you buy. Drag to pan; use the + / − buttons or the mouse wheel to zoom.
- **Golden Tickets:** every R&D purchase earns tickets. Pricier upgrades earn more.
- **Price inflation:** every R&D upgrade you own raises all R&D prices by 5%, so the order you buy in matters. Selling resets prices.
- **Sell the Cannery:** from Day 10, reset cash, R&D and days to start fresh in a new valley. Every upgrade you rebuy earns tickets again.
- **The Boardroom:** 98 permanent single-purchase upgrades bought with tickets, ending in **Golden Retirement**.
- **Lucky Lever:** a slot machine that unlocks on Day 12.
- Progress saves automatically in the browser (`localStorage`). Older saves are converted to the new tree automatically.

## Project layout

| File | What it is |
| --- | --- |
| `index.html` | The whole game: HTML, CSS and JavaScript in one file. |
| `tools/sim.js` | Economy simulator that estimates time to complete the game. |
| `tools/layout.js` | Recomputes skill tree node positions after you add or remove upgrades. |

### Tuning the economy

All balance numbers live between the `//@ECON-START` and `//@ECON-END` markers in `index.html`: upgrade lines (how many upgrades each has, prices, effects), the Boardroom, the ticket formula, price inflation (`INF`), press and vacuum base speeds (`PRESS_T`, `VAC_F`), closing time and critter scaling (`HPA`, `HPB`, `VALG`). The simulator reads that same section, so after changing numbers run:

```bash
node tools/sim.js
```

It prints each simulated cannery and the total hours to Golden Retirement (currently about 200–220 hours). Optional settings:

```bash
IDLE=6 node tools/sim.js            # sells sooner after purchases dry up
IDLE=10 node tools/sim.js           # keeps going longer before selling
SKILL=0.7 OH=30 node tools/sim.js   # weaker aim, slower menus
```

The simulator models a reasonably skilled player and leaves out the slot machine, so treat its numbers as estimates.

### Adding or changing upgrades

If you change how many upgrades a line has, or add a line, regenerate the tree layout:

```bash
node tools/layout.js
```

This writes `tools/layout.json`. Replace the `const LAYOUT={...}` line in `index.html` with `const LAYOUT=` followed by that file's contents and a `;`. Upgrades without a saved position stack on their line's anchor point until you do this.
