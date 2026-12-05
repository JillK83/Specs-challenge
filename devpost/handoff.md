# Bridge & Boroughs Coin Run — Build Handoff

**Build:** v2  
**Date:** 2026-12-05  
**Status:** Layout and logic complete; 9/9 self-tests pass; interactive click flow untested

---

## What's Built

### Files added
| File | Purpose |
|---|---|
| `Assets/Scripts/RouteData.ts` | Baked route data — 310 waypoints, 40 coins, 6 events, 3 stops, 10-point fallback |
| `Assets/Scripts/RunLogic.ts` | Pure TS game logic — state machine, scoring, multiplier, caution/stop handling |
| `Assets/Scripts/BridgeRun.ts` | Main component — scene builder, view update loop, SIK button wiring, self-test |
| `Assets/Materials/BridgeFlat.mat` | Shared base material (DefaultSphereSimpleShader pass, baseColor, twoSided, depth on) |
| `devpost/handoff.md` | This file |

### Scene objects created
- `BridgeRunRoot` — holds the `BridgeRun` ScriptComponent
- All geometry built procedurally at runtime: `LayoutRoot`, `MapPivot`, slab, ribbon (magenta land / blue bridge sections), 40 coins, runner dot, 3 stop pins with labels, HUD text (left and right), controls strip (4 SIK buttons + colliders), stop panel with token disc

### Layout (confirmed by layout report)
| Element | Screen position |
|---|---|
| MapPivot | 0.50, 0.49 — center ✅ |
| Runner | 0.29, 0.46 — left of center at start ✅ |
| HUD left | 0.05, 0.40 — upper left ✅ |
| HUD right | 0.95, 0.40 — upper right ✅ |
| Stop panel | 0.95, 0.55 — right side, below HUD ✅ |

---

## Self-Tests: 9/9 PASS

All cases run headless in `BridgeRun.onAwake` before scene initialization. Each creates its own `RunLogic` instance and prints `SELFTEST PASS` or `SELFTEST FAIL:<reason>`.

| Case | What it proves | Result |
|---|---|---|
| (a) | `start()` → `RUN_FORWARD` | PASS |
| (b) | First coin adds 10 × multiplier | PASS |
| (c) | Caution zone pauses, multiplier holds, auto-resumes after 3 s | PASS |
| (d) | Stop 1 `collectToken()` → 2x, ★ 1/3 | PASS |
| (e) | `wait60s()` drops multiplier once per stop only | PASS |
| (f) | 3 stops → 3x cap, cannot exceed | PASS |
| (g) | Route end → `RUN_COMPLETE`, ★ 3/3 auto-awarded | PASS |
| (h) | Empty waypoints → fallback warning, still completes ★ 3/3 | PASS |
| (i) | All UI strings are 6 words or fewer | PASS |

---

## Untested (require interactive use)

### Interactive click flow
The SIK `Interactable` + box collider buttons and token disc are wired; the callbacks call the correct `RunLogic` methods. But pinch interaction has not been exercised in the preview. To test:

1. Open Interactive Preview (WASD to move, right-drag to look, click = pinch)
2. Stand roughly 120 cm from the map — the preview room floor tile is a useful reference
3. Click **Start run** → runner dot should begin moving, coins should pop and score increment
4. Wait for the stairs caution (~1836 m, ~22 s at 1x speed) → HUD should show "Stairs · slow down", coins ahead should dim
5. Click **Go** or wait 3 s → run resumes
6. At each stop, click **Collect** or the token disc → tag lines should appear for 4 s, multiplier should rise
7. Click **Wait 60 s** at a stop → multiplier should drop one step, "Rested · Nx" should show once
8. At route end, stop panel should show summary with total score, ★ 3/3, Best Nx
9. Click **Run again** or **Reset** → returns to READY

### HUD state label
The `hudState` Text component updates to `rl.state` (or `rl.warningMsg` if set). That the label visibly changes between `READY` → `RUN_FORWARD` → `STOP_PAUSED` → `RUN_COMPLETE` as the runner progresses has not been visually confirmed — only that the data driving it is correct (proven by self-tests).

---

## Known Issues

### Slab and element shader gradient
**Issue:** All procedural geometry uses a clone of `BridgeFlat.mat`, which is backed by `DefaultSphereSimpleShader`. That shader bakes in a radial gradient/highlight effect and a secondary color, so the slab reads as pink-to-white instead of flat beige, and all boxes have a soft highlight regardless of `baseColor`.

**Why it happened:** `createNativeAsset('Material', …)` creates a bare Material with no shader pass. The only available pass with a `baseColor` property in this project was `DefaultSphereSimpleShader` from UIKit.

**Fix options:**
1. Import a flat unlit `.ss` shader graph into `Assets/Materials/` and use it instead of DefaultSphereSimpleShader
2. Use Lens Studio's built-in "Unlit" material preset (available in the Asset Library) and reference its path in `requireAsset`
3. Set the shader graph's secondary color and all gradient ports to match baseColor to neutralise the gradient at edit time via ExecuteEditorCode

This is cosmetic only — geometry, positions, colors, and all logic are correct.

---

## Next Steps (in order)

1. **Fix shader gradient** — swap in a flat unlit material so colors render as designed
2. **Interactive click test** — walk through the full flow in Interactive Preview as described above
3. **HUD text size check** — confirm score, multiplier, stop count, and next-stop label are readable at ~120 cm; adjust `TS.HUD` size constant if needed
4. **Record devpost video** — ≤3 min, show READY → start → 1 coin pop → 1 stop collect → route complete
5. **Make repo public** — project + `devpost/` folder
6. **Submit** — devpost.com per brief instructions
