Here's a guide to all the constants in `Game.jsx` (lines 4–13):

---

## Game Constants — `flappy-bird-react/src/Game.jsx`

### Canvas Size

| Constant | Line | Default | Purpose |
|----------|------|---------|---------|
| `W` | 4 | `400` | Canvas width in pixels |
| `H` | 5 | `600` | Canvas height in pixels |

The bird, pipes, ground, and overlay all scale relative to these. Changing them resizes the entire game viewport.

---

### Physics

| Constant | Line | Default | Purpose |
|----------|------|---------|---------|
| `GRAVITY` | 6 | `0.25` | Added to vertical velocity every frame — higher = falls faster |
| `FLAP_FORCE` | 7 | `-5` | Vertical velocity applied on each flap — more negative = flaps higher |

**To make the game feel floatier:** lower `GRAVITY` (e.g. `0.15`) and reduce the magnitude of `FLAP_FORCE` (e.g. `-4`).  
**To make it feel heavier:** raise `GRAVITY` (e.g. `0.4`) and increase `FLAP_FORCE` magnitude (e.g. `-7`).

---

### Pipes

| Constant | Line | Default | Purpose |
|----------|------|---------|---------|
| `PIPE_SPEED` | 8 | `2` | Pixels per frame pipes move left — higher = faster scrolling |
| `PIPE_WIDTH` | 9 | `60` | Width of each pipe in pixels |
| `PIPE_GAP` | 10 | `210` | Vertical gap between top and bottom pipe — smaller = harder |
| `PIPE_INTERVAL` | 11 | `120` | Frames between new pipe spawns — lower = more frequent pipes |

**To make pipes harder:** decrease `PIPE_GAP` (e.g. `150`) or increase `PIPE_SPEED` (e.g. `3`).  
**To reduce pipe frequency:** increase `PIPE_INTERVAL` (e.g. `180`).

---

### Bird

| Constant | Line | Default | Purpose |
|----------|------|---------|---------|
| `BIRD_X` | 12 | `80` | Fixed horizontal position of the bird (pixels from left) |
| `BIRD_SIZE` | 13 | `24` | Diameter of the bird's body — also affects hitbox radius (`BIRD_SIZE / 2 - 3`) |

**To give more reaction time:** increase `BIRD_X` (moves bird right, seeing pipes sooner).  
**To make the hitbox more forgiving:** increase the `- 3` offset in `checkCollision` at line 88, or shrink `BIRD_SIZE`.

---

### How to change them

Open `flappy-bird-react/src/Game.jsx` and edit the values at the top of the file (lines 4–13). For example, to create an easy mode:

```js
const GRAVITY = 0.18
const FLAP_FORCE = -4.5
const PIPE_GAP = 260
const PIPE_SPEED = 1.5
const PIPE_INTERVAL = 150
```

All constants are used directly throughout the `update`, `draw`, and `checkCollision` functions — no other files need to change.
