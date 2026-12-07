<h1 align="center">🧁 Cupcake Cave Adventure 🍰</h1>

<p align="center">
  <b>A 2.5D co-op candy platformer: bounce on mixers, catch cupcakes, feed the grumpy gumdrops!</b>
</p>

<img width="1829" height="914" alt="1" src="https://github.com/user-attachments/assets/040ab826-9f15-4fd0-b55b-0a1e53ca9323" />

<p align="center">
  <img alt="Three.js" src="https://img.shields.io/badge/Three.js-0.170-ff69b4">
  <img alt="JavaScript" src="https://img.shields.io/badge/JavaScript-ES%20Modules-f7df1e">
  <img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-blue">
  <img alt="Players" src="https://img.shields.io/badge/players-1%E2%80%933-b356e8">
</p>

---

## About

The grumpy gummies are throwing cupcakes! Team up as adorable bunnies, catch the flying cupcakes, throw them back to feed the gummy bears, dodge the dive-bombing bees, and make it all the way through the **Cake Cave** to the rainbow portal.

Built with **Three.js** and plain JavaScript. There's no framework and no build step, just a tiny Node static server.

## Features

- 🐰 **1–3 player co-op** on one keyboard, or with gamepads
- 🧁 **Catch & throw mechanic**: catch the cupcakes the gummies throw at you, then throw them back
- 🍬 **Candy world**: sponge-cake cliffs, striped lollipops, jelly layers, sprinkles and giant cupcake liners
- 🎀 **Bounce pads**: spring off pink stand mixers, or stomp on a gummy's head
- 🐝 **Bees** that hover, then dive at you
- ✨ **Power-ups**: wings, sparkle star and hearts
- 🎉 Confetti, squash-and-stretch animation, a procedural soundtrack and sound effects

## Meet the team

| Player | Bunny | Colour |
|:------:|:-----:|:------:|
| 1 | **Berry** | Pink |
| 2 | **Minty** | Aqua |
| 3 | **Plum** | Purple |

## How to play

Press a player's **JUMP** key on the title screen to join or leave, then press **Enter** to start.

### Controls

| | Player 1 (Berry) | Player 2 (Minty) | Player 3 (Plum) |
|---|:---:|:---:|:---:|
| Move | `A` / `D` | `←` / `→` | `J` / `L` |
| Jump | `W` or `Space` | `↑` | `I` |
| Catch & throw | `S` or `F` | `↓` | `K` |
| Gamepad | Pad 1 | Pad 2 | Pad 3 |

**Gamepad:** left stick or D-pad to move, **A** to jump, **X / B** to catch & throw, **Start** to begin.

**Everyone:** `Enter` start · `P` / `Esc` pause · `M` music on/off

### Rules of the cave

- **Catch** a thrown cupcake with the action button, then **throw** it back at a gummy bear to feed it (or at a bee to pop it).
- **Stomp** on a gummy's head or a bee to bounce off it.
- Pick up dropped cupcakes to stock up. You can carry up to 3.
- The team shares **5 lives**. When a bunny is knocked out, they float back in near a teammate after a few seconds.
- Falling into a pit hurts, so watch your step.
- Walk through the giant cupcake door to enter the **Cake Cave**, then reach the rainbow portal at the end to win.

### Power-ups

| Power-up | Effect |
|---|---|
| 🪽 **Wings** | Hold **JUMP** to fly for about 8 seconds |
| ⭐ **Sparkle star** | Invincible for about 9 seconds. Touching baddies feeds them or pops them |
| 💖 **Heart** | Restores health |

### Scoring

| Action | Points |
|---|:---:|
| Catch a cupcake | 10 |
| Grab a power-up | 50 |
| Pop a bee | 75 |
| Feed a gummy bear | 100 |

## Getting started

### Prerequisites

- [Node.js](https://nodejs.org/) (any recent version)
- A browser with WebGL support

### Run it

```bash
# 1. Clone the repo
git clone https://github.com/MinahilImran836/cupcake-cave-adventure.git
cd cupcake-cave-adventure

# 2. Install dependencies (just Three.js)
npm install

# 3. Start the game
npm start
```

Then open **http://localhost:3000** in your browser. 🎮

Want a different port?

```bash
PORT=8080 npm start
```

## Project structure

```
cupcake-cave-adventure/
├── server.js          # Tiny static file server (serves Three.js from node_modules)
├── package.json
├── docs/
│   └── screenshot.png # README screenshot
└── public/
    ├── index.html     # HUD, title screen and styles
    └── js/
        ├── main.js    # Game loop, physics, enemies, camera, win/lose logic
        ├── world.js   # Level building: terrain, decorations, enemies, power-ups
        ├── models.js  # Procedural 3D models: bunnies, gummies, bees, cupcakes
        ├── input.js   # Keyboard and gamepad input for up to 3 players
        ├── hud.js     # Player cards, lives, score, toasts and messages
        └── audio.js   # Procedural music and sound effects
```

## Developer tips

Jump straight to a spot in the level with three players by adding a hash to the URL:

```
http://localhost:3000/#test:cave:150
```

## Tech stack

- [Three.js](https://threejs.org/) for rendering, lighting, shadows and the instanced confetti
- Vanilla JavaScript (ES modules + import maps)
- Web Audio API for music and sound effects
- Gamepad API for controller support
- Node.js `http` module for serving files<img width="1829" height="914" alt="1" src="https://github.com/user-attachments/assets/0bb5b2b9-cf9f-4021-8fa7-13299956e9db" />
