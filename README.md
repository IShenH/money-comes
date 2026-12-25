English | [简体中文](README.zh-CN.md)

# Money Comes (钱来了)

A vertical-screen HTML5 mini-game built as a single self-contained file. Coins and bills rain from the sky; play as a suited office worker dodging, jumping, slashing, and stepping on falling stacks of money to climb above the city skyline.

Zero server required—open the HTML file directly in a browser or upload it straight to Bilibili Toy.

## Current Versions

| File | Description |
|---|---|
| `game-v3.0-slow.html` | Source build without embedded voice clips (falls back to browser TTS) |
| `game-v3.0-voice-a.html` | Release build with embedded voice pack A (ready to upload) |
| `game-v3.0-voice-b.html` | Release build with embedded voice pack B |

All three files are standalone single-file builds with audio inlined as base64 and no external dependencies.

## Controls

| Action | Keyboard | Mobile |
|---|---|---|
| Move | `A` / `D` | Left / Right buttons |
| Jump | `W` / `Space` (hold for higher jump) | Jump button |
| Fast fall | `S` | — |
| Horizontal slash | `J` | Slash button |
| Uppercut | `K` | Uppercut button |
| God mode (test) | `I` | — |

## Core Mechanics

- **Bills:** Slice in half with either slash or uppercut.
- **Gold / Silver Coins:** Cannot be sliced, but an uppercut launches them upward to shatter other bills and chain into more coins.
- **Gold Ingots:** Unbreakable—dodge them.
- **Stepping on Money:** Landing on top of a falling stack lets you stand on it and briefly brake its fall (bills hold `0.55s`, coins hold `0.95s`, ingots cannot be stepped on). Once stepped on, that stack becomes harmless even after it resumes falling.
- Three hits end the run. Landed money piles up as columns you can climb as the camera tracks upward across four background zones: interior wall → building exterior → city skyline → night sky.

## Directory Structure

```text
game-v3.0-*.html   Current standalone builds
GDD.md             Game design document
tools/             Audio inlining script
vo/                Raw voiceover mp3 assets
archive/           Historical builds (v0.1 – v2.5)
```

## Audio Embedding Tool

Inline voiceover files into a standalone HTML build:

```bash
node tools/embed-audio.mjs --hit vo/hit-yunxi.mp3 --dodge vo/dodge-yunjian.mp3 --pitch -2 --tv
```

- `--pitch -2`: Lower pitch by 2 semitones without changing speed
- `--tv`: Apply retro TV filter (high-pass 200Hz + low-pass 3.6kHz + compression + limiter)

## Debug URL Parameters

| Parameter | Effect |
|---|---|
| `?sim=1800` | Simulate 30 seconds synchronously and print density/height stats |
| `?god=1` | Enable god mode |
| `?h=8` | Start at a specific height |
| `?combotest=1` | Verify combo and hit-stop behavior |
| `?comboview=1&c=13` | Render a frame at a specific combo count |
| `?pitchtest=1` | Verify uppercut launch chaining |
| `?steptest=1` | Verify stepping, brake duration, and damage logic |
| `?stepview=1` | Render the exact frame of stepping on money |
| `?boxview=1` | Preview the pseudo-3D falling bill box |
| `?jumptest=1` | Measure jump height and horizontal distance across hold durations |

## Roadmap

- [x] Step-on-money braking mechanic (v2.8)
- [x] Pseudo-3D three-face bill boxes (v2.8)
- [x] Variable jump height and air control (v2.9)
- [x] Halved spawn rate and fall speed for tighter readability (v3.0)
- [ ] Chained step-jumps between midair money stacks
- [ ] Sliced bill fragments contributing to climbable piles
- [ ] More uneven, organic pile silhouettes
