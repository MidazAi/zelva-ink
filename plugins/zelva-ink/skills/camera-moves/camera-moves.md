# Camera moves

Measured on the 10 most viewed Zelva Shorts (94 shots in 940 s): **one unbroken camera move every ≈ 10 s**, and the
camera is moving on **98 % of frames** (the longest still moment was 0.79 s). The story is told by the camera flying
from one drawing into the next, not by cutting. Our rule: **the camera never stops.**

## How the engine's camera works
A pinhole camera in front of flat cards. A card at depth `z` is drawn at scale `s = k·3 / (z − c)`: `k` is the lens
(the framing), `c` is the dolly (how far the camera has pushed in). The horizon line is solved so the target sits in
the middle of the frame. Code: `src/camera.ts`.

## Framings (`camera.framing`)
| Framing | Lens k | Use it for |
|---|---|---|
| `wide` | 0.95 | the place and the year ("Kentucky, 1931.") |
| `full` | 1.45 | a whole person or a group, head to feet |
| `medium` | 2.15 | waist up: talking, holding something |
| `close` | 3.3 | head and shoulders: a reaction |
| `face` | 5.0 | the face only: the decision, the feeling word |
| `detail` | 3.6 | an object: the sign, the gun, the fallen hat |

## Moves (`camera.move`, `amount` scales it, default 1)
| Move | What it does | Use it for |
|---|---|---|
| `push` | dollies in toward the target | tension, a decision, a feeling building |
| `pull` | dollies back | a reveal, a consequence, the end |
| `glide-left` / `glide-right` | slides sideways, ≈ 46 px/s; near cards slide faster than far ones | places, walking, time passing |
| `rise` / `sink` | moves up / down | arriving, leaving, a fall |
| `drift` | a slow wander | calm moments |
| `shake` | `{ "at": "w:Bang", "amount": 1 }` on top of any move | a hit, a shot, a slam |

## Rules
- Every shot has a move. Never a still frame.
- A shot is at least 0.6 s; most are 1.5–4 s. Cut on a word (`"from": "w:Kentucky"`), never in the middle of one.
- Change framing at every cut (wide → close, not wide → wide).
- The camera follows a walking character on its own (the target moves with them).
- Put a foreground card in front so the glide shows depth.
- Target a character (`"target": "harland"`) or a point (`"target": [x, y, z]`).
