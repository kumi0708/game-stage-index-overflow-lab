[日本語](README.md) | **English**

# Hamidashi — There are eight seas. In the 36th, I found me

Dive into a shell with no number and you arrive in sea 36, which should not exist. It is a giant sea built from your own sprite. Break it and you lose a piece of yourself. Stack gold on its head and you wear a crown. This pixel-art action game turns the out-of-bounds read behind a famous "minus world" into its rules. *Hamidashi* is Japanese for "sticking out past the edge."

### ▶ [Play in your browser](https://kumi0708.github.io/game-stage-index-overflow-lab/?lang=en)

[![Title screen](docs/images/hero-en.png)](https://kumi0708.github.io/game-stage-index-overflow-lab/?lang=en)

| [Play](https://kumi0708.github.io/game-stage-index-overflow-lab/?lang=en) | [Lab](https://kumi0708.github.io/game-stage-index-overflow-lab/?lang=en#/lab) |
|---|---|
| Three stages, plus Open Water, where you can swim through all 64 pages of memory | Paint into memory, see why 36−1 reads −1, read entry 101 of a 100-point grid |

## Past the fence

![Entering a blank shell, crashing through the fence after sea 8, and landing in sea 36](docs/images/fly.gif)

Only seas 1 to 8 exist. From 9 on, memory holds creature art, music, letters, and colors. The shell never checks the range, so you fly straight through to 36.

The 64 small pictures along the bottom are the game's entire memory. The porthole at top right shows what you look like right now.

## Stages

| 1 The Unnumbered Shell | 2 The Giant Me | 3 Night Is Three Bits |
|---|---|---|
| ![Stage 1](docs/images/stage1.png) | ![Stage 2](docs/images/stage2.png) | ![Stage 3](docs/images/stage3.png) |
| Dive into a shell before the crab numbers it | Carry gold and crown the giant you | Cross the letters and break the bits that make it night |

Clear a stage and you get a short note on what just happened.

![Clear screen, with the small you wearing the crown](docs/images/clear-en.png)

After stage 3, try Open Water. Fly to any number, then break or place cells anywhere in memory.

![Seas 4 and 5, music, unused art, letters, and the color table](docs/images/worlds.png)

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Swim | Arrows / WASD | Left stick |
| Dash and break | Space | Dash |
| Place cells you picked up (hold to repeat) | Z | Place |
| Restart / title | R / Esc | Buttons at top left |

![Phone screens](docs/images/mobile.png)

## How it works

### 1. Using a value before it is written

![Entering before the crab writes uses the leftover 36](docs/images/fig-race-en.svg)

A shell's destination is set when the crab paints a number on its sign. Get there first and the shell uses whatever was left over. The leftover 36 is the character code for a blank, so the sign looks empty.

In the original glitch, slipping through a wall lets the player reach the warp pipes before their setup runs. The blank character code `0x24`, or 36, is then used as the world number.

```js
const LEFTOVER = [BLANK, 5, BLANK], PROPER = [4, 3, 2]; // before and after the crab writes
```

Code: [`core.mjs`](docs/js/core.mjs) (`SHELLS`, `warp`)

### 2. From number to address, with no range check

![The address of No. 36 lands on the player sprite](docs/images/fig-address-en.svg)

Seas, art, music, letters, and colors all live in one 4096-byte array. Multiply the sea number by 64 to find where to start reading. The formula works for 36 too, and gives 2240. That is where your sprite is stored.

```js
export const address = n => (n - 1) * SIZE;             // never checks for 1–8
export const inRange = n => n >= 1 && n <= SEA;         // what should run first
```

Here is the whole array drawn as 64 seas. Only 1 to 8 were ever meant to be seas.

![All 4096 bytes drawn as 64 seas](docs/images/atlas.png)

Code: [`rom.mjs`](docs/js/rom.mjs) (`SECTIONS`, `address`, `inRange`)

### 3. Two bytes make eight cells

![Two bytes make the colors of eight cells](docs/images/fig-planes-en.svg)

Art uses two bits per cell, the same idea as the NES. One byte holds the low bits of eight cells, and the byte eight places later holds the high bits. Together they give a color from 0 to 3. Zero is open water, and 1 to 3 are solid cells.

Music and text also turn into some pattern when read by the same rule. That is why reading out of bounds does not always crash.

```js
export function get(n, x, y) {
  const { low, bit } = locate(n, x, y);
  return ROM[low] >> bit & 1 | (ROM[low + 8] >> bit & 1) << 1;
}
```

Code: [`rom.mjs`](docs/js/rom.mjs) (`locate`, `get`, `set`), [`pictures.mjs`](docs/js/pictures.mjs)

### 4. The giant sea and the small you share bytes

![The giant sea and the small player read the same 64 bytes](docs/images/fig-share-en.svg)

![Placing gold on the giant you puts a crown on the small you](docs/images/crown.gif)

Change one cell in sea 36 and one pixel of you changes. There is no copy to keep in sync. Both are drawn from the same 64 bytes every time.

A bad read may only look strange. A bad **write** damages unrelated data somewhere else. When a bug eats the giant crown, yours loses a piece for the same reason.

![Painting No. 36 in the lab changes two bytes and the player together](docs/images/lab-paint.gif)

Code: [`art.mjs`](docs/js/art.mjs) (`paintRoom`, `me`), [`core.mjs`](docs/js/core.mjs) (`smash`, `place`), [`lab.mjs`](docs/js/lab.mjs)

### 5. Three bits bring the morning

![The world brightens each time a night bit breaks](docs/images/dawn.gif)

![Three bits in the color table set the darkness](docs/images/fig-night-en.svg)

Seas 48 and 49 are the color table. Three of its bytes each add 64 to the darkness. Break a glowing cell and its bit becomes 0, which brightens the entire world by one step.

```js
export const night = () => (ROM[AT.color + 15] + ROM[AT.color + 63] + ROM[AT.color + 111]) / 192;
```

Break other parts of the table in Open Water and every sea changes color.

Code: [`rom.mjs`](docs/js/rom.mjs) (`NIGHT`, `night`, `palette`), [`view.mjs`](docs/js/view.mjs) (`nightfall`)

### 6. Why "36−1" reads "−1"

![36 is a blank, so 36−1 looks like −1](docs/images/fig-code-en.svg)

![Sweeping the number shows digits, letters, a blank, then other data](docs/images/lab-sign.gif)

The number is sent to the screen as a character code. 10 shows as A, 35 as Z, and 36 as a blank. The first character disappears and "36−1" looks like " −1". Nobody designed a negative stage.

The font has an end as well. From 40 on, other data shows up in the shape of a letter.

Code: [`art.mjs`](docs/js/art.mjs) (`glyph`), [`lab.mjs`](docs/js/lab.mjs) (`sign`)

### 7. Letters and music can break too

![Original text on the left; on the right, after editing the art for O and I](docs/images/font.png)

Letter art is stored in 38 to 47. Fill in one "O" there and every "O" drawn from it changes.

Music is in 13 to 20, one byte per note. The low four bits set the pitch and the high four pick the chord. The player reads memory for every note, so whatever you break is heard the next time the song comes around.

![One frame: everything reads the same array](docs/images/fig-loop-en.svg)

Code: [`audio.mjs`](docs/js/audio.mjs) (`music`), [`rom.mjs`](docs/js/rom.mjs) (`SONG`, `FONT`)

### 8. Simulations can read entry 101 as well

![After 100 points, entry 101 holds a temperature of 293](docs/images/fig-grid-en.svg)

Physics simulations also divide space into a grid and store it in an array. The lab finds the voltage at 10×10 points between a 100 V plate and a 0 V plate by averaging neighbors over and over.

To the right of the last column is the 0 V plate. If the code just adds 10 to the index, the neighbor of point 91 becomes entry 101. That entry holds a temperature setting, 293, and the solver takes it as 293 V.

```js
const right = i + N < limit ? m[i + N] : 0; // correct when limit is 100
```

![Left: the correct result. Right: reading up to entry 101, then 105](docs/images/lab-field.gif)

| Reads up to | Current in | Current out | Highest voltage |
|---|---|---|---|
| 100 (correct) | 91 | 91 | 91 V |
| 101 | 64 | 357 | 154 V |

The formula has not changed at all. Even so, some points exceed the plate's 100 V, and current in no longer equals current out. **Checking a quantity that should be conserved** is a good way to catch a wrong index.

Code: [`field.mjs`](docs/js/field.mjs) (`relax`, `currents`)

### 9. The fix is one line before use

```js
if (s.check && !inRange(n)) return { type: 'blocked', n };
```

Turn on "Range check" in Open Water and you can no longer fly past 8. What matters is checking the number **right before it is used**. Many languages stop when you index past the end of an array. That does not help when you divide one large array yourself, as this game does, because the bad index is still inside it.

Code: [`core.mjs`](docs/js/core.mjs) (`warp`, `fenced`)

### 10. An autopilot proves each stage can be cleared

The autopilot searches for the shortest route, counting breakable cells as a few extra steps and rock as impassable, then turns it into key input. The tests play all three stages to the end this way. It also builds the crown behind the title screen.

- Changing one cell flips at most one bit in each of two bytes
- A blank shell leads to 36, and a numbered one to a normal sea
- Current balances when reading stops at 100, and fails to when it reads 101

Code: [`bot.mjs`](docs/js/bot.mjs), [`test/`](test)

### 11. Pixel art drawn in code

![Four steps from back to front: water and ridges, terrain, shells and signs, light](docs/images/layers.png)

- **Dithering**: 4×4 dot patterns blend a small number of color steps. Borders between seas dissolve the same way.
- **Inside and outside**: Seas 1 to 8 are drawn as connected rock and coral. Everything past them is drawn as blocks, so each cell of data stays visible.
- **Far ridges**: The 192 bytes in 50 to 52 are read as hill heights.
- **Numbers in the water**: The faint hex digits in the outer seas are bytes from that part of memory.
- **Redrawing**: Each sea is drawn once and kept. Only edited ones are drawn again.

The game loads no image or audio files.

Code: [`art.mjs`](docs/js/art.mjs), [`view.mjs`](docs/js/view.mjs)

## Files

| Path | Role |
|---|---|
| `docs/js/rom.mjs`, `pictures.mjs` | The 4096 bytes and the art they are built from |
| `docs/js/core.mjs` | Swimming, breaking and placing, shells, bugs, stages |
| `docs/js/view.mjs`, `art.mjs` | Rendering and pixel art |
| `docs/js/game.mjs`, `app.mjs`, `audio.mjs` | Game flow, input, page switching, sound |
| `docs/js/lab.mjs`, `field.mjs` | The lab and the voltage solver |
| `docs/js/bot.mjs` | Autopilot |
| `tools/` | Scripts that export diagrams, screenshots, and GIFs |

## Run it locally

```bash
python3 -m http.server 8000 --directory docs
```

Open <http://localhost:8000>. There is no build step and nothing to install.

```bash
npm test
```

Use `node tools/diagrams.mjs` to export the diagrams and `node tools/capture.mjs` for screenshots. The second one needs `playwright-core`, Chrome, and Pillow.

---

The subject is the "minus world" known from *Super Mario Bros.* (1985). The original loads an existing underwater stage, and in the cartridge version its exit pipe leads back to the start of the same stage. The memory layout, the sprite at No. 36, and the rewriting rules were made up for this game. Characters, stages, and sound are original, and this project has no connection to Nintendo.
