comm---
status: approved
version: 2
---

# Design brief v2: Bridge & Boroughs Coin Run (simplified layout)

<!-- Fresh-start brief. v1 (design-brief.md) had working game logic but a layout that never framed correctly in the Lens Studio preview. v2 keeps the v1 logic, route and scoring, and replaces the whole layout with one fixed, measured frame. Build from this file alone. Do not ask questions. Where something is unclear, pick the simplest option that keeps the done criteria passing and list it in your report. -->

## Assumptions (decided without asking)
- **Preview first.** The target is a clean demo in Lens Studio's Spectacles preview. Real-glasses comfort is out of scope for this pass.
- **One view only.** v1's first-person "dive-in" stop scenes are cut. Tour stops happen on the map: the runner pauses at the pin and a token panel appears beside the map.
- **The v1 More card is cut.** Each stop shows its token and a 2-line tag only.
- **One frame for everything.** All content is built in code under one `LayoutRoot` whose frame equals the camera's frame (see "Coordinate frame"). Nothing is hand-placed in the scene.
- **No UI Kit buttons.** Buttons are small custom boxes with text, made pinchable with SIK `Interactable` plus a fitted collider.
- **The Debug column is gone.** A 4-button controls strip under the map replaces it: `Start run` (context button), `Next stop`, `Wait 60 s`, `Reset`.
- **Route data is baked into code** (`RouteData.ts`, generated from `devpost/route.json` at build time), so the Lens never reads files at runtime. The 10-point fallback still guards it.
- **No LEAF.** Logic is checked by an in-script self-test that prints to the Logger. Layout is checked by a screen-space report and a preview screenshot.
- Every number below is a starting value in centimeters (Lens Studio units). Tune only through the named constants.

## Hard constraints (learned the hard way)
1. **The camera looks down -Z.** Everything the user should see sits at negative Z in the camera frame. +X is right, +Y is up.
2. **The SPECS view is narrow:** about ±23° horizontal and ±9° vertical. Design to a **safe box of ±20° × ±8°**. At 120 cm away that's only **87 cm wide × 34 cm tall**. Everything in this brief fits that box.
3. **Never mix frames.** v1 put the slab in world space at `(0, 70, -115)` and the buttons and HUD camera-local at Z -110 to -140. They never lined up. In v2 every object is a child of `LayoutRoot`, and every position below is in that one frame.
4. **High contrast, opaque colors.** A white route on a light slab vanished. The route, pins, coins and runner are dark or saturated, opaque and unlit, on a light slab.
5. **No big flat translucent quads.** The large translucent blue UI Kit buttons covered the map. Buttons here are small (8 × 3 cm), opaque and sit below the map.
6. **Input = mouse click in Interactive Preview, which SIK treats as a pinch.** Use SIK `Interactable` with a box `ColliderComponent` that matches the visible button. No Physics Body, no poke or press-depth buttons, no UI Kit.
7. **Do not run, install or reference the Leaf package.** It's incompatible with this project's SIK version.

## Coordinate frame
- Create one SceneObject, `LayoutRoot`, at the scene root.
- On the **3rd frame** after start (use an `UpdateEvent` counter, so the preview camera has its pose), copy the camera's **world position and full world rotation** (pitch included) onto `LayoutRoot`. Do the same again on **Reset**.
- After that, `LayoutRoot` stays put in the world, so the user can still walk around the map with WASD.
- Fallback constant `HEAD_LOCK` (default `false`). When `true`, parent `LayoutRoot` to the camera with a zero local transform. All positions below are already camera-local, so nothing else changes. Use this if pass 1 shows content out of frame.
- Camera near plane at most 1 cm, far plane at least 1000 cm.

## Layout (all values in `LayoutRoot` space, cm)
Put every value here in one `LAYOUT` constant object at the top of the script.

Expected frame (what the preview should show):
```
+---------------------------------------------------------------+
| ◎ 240                                      Next: DUMBO        |
| 2x            [ tilted route map, whole    Tour stop          |
| ★ 1/3           loop, pins, coins ]        RUN_FORWARD        |
|                                            (token panel here  |
|                                             during stops)     |
|          [Start run] [Next stop] [Wait 60 s] [Reset]          |
+---------------------------------------------------------------+
```

| Group | Position (x, y, z) | Rotation | Size | Screen angle (approx.) |
|---|---|---|---|---|
| `MapPivot` | (0, 1, -120) | X = +55° (far edge tilts up toward the viewer) | slab box 42 × 28 × 1 (W × D × T), top face at local y = 0 | ±10.6° h, +5.6° to -5.4° v |
| `HudLeft` | (-31, 8, -120) | 0 | 3 lines, cap height 1.4, line step 2.2, max 14 wide | -18° to -10° h, about +5° v |
| `HudRight` | (31, 8, -120) | 0 | 3 lines (3rd is the state label, cap 0.9, gray), max 16 wide | +10° to +19° h, about +5° v |
| `StopPanel` (tour stops and summary only) | (31, -4, -118) | 0 | token disc 6 cm across, axis toward camera, at local y +1; 2-line tag at local y -5, cap 1.2, max 10 wide | +10° to +18° h, 0° to -5° v |
| `ControlsStrip` | (0, -13, -110) | 0 | 4 buttons 8 × 3 × 0.4, centers x = -13.5, -4.5, 4.5, 13.5 (1 cm gaps); label cap 1.1 | ±9° h, -6.0° to -7.5° v |
| `SafeFrame` (debug only) | (0, 0, -120) | 0 | outline 87.4 × 33.8, line 0.2, magenta; on while `SHOW_SAFE_FRAME = true` | the full safe box |

Map contents (children of `MapPivot`, local coords, slab top at y = 0):
- **Route to map:** `x = slabX × 35`, `z = -slabZ × 35` (slabZ points away from the user, which is -Z). The route then spans about 35 × 24 cm, inside the 42 × 28 slab.
- **Route ribbon:** 0.8 cm wide, at y +0.4 (y +1.0 on points tagged `bridge`). Build it with `MeshBuilder` as one quad strip from every 3rd point. Offset overlapping return-path segments 1 cm sideways. Fallback: thin box segments.
- **Coins:** ~20 flat discs, 1.2 cm across, 0.3 thick, at y +0.8. Evenly spaced, each at least 2 cm from other coins and stop pins.
- **Runner:** sphere 1.6 cm across, at y +1.2.
- **Stop pins:** a 1.4 cm ball on a 0.3 cm stem, 3 cm tall along local +Y. Colors gold, teal, red. A check mark (or the ball turning green) after the token is collected.
- **Pin labels:** `Brooklyn Bridge`, `DUMBO`, `Doyers St`, plus `Start` at point 0. Cap height 1.0. Offset 2 cm toward the slab center, so no label hangs off the edge. Give each label a local rotation of X = -55° so it faces the camera, not the sky.
- **Caution tags:** small amber text at each caution zone, cap 0.9, shown only while that pause is active.

Text:
- World-space Text components only. No ScreenTransform, no orthographic camera.
- With zero rotation, text faces +Z, toward the camera. If text shows mirrored or missing in pass 1, rotate it 180° on Y, once, for all text.
- Tune one constant, `TEXT_SIZE`, so a button label fills about 60% of the button's height.

## Visibility rules (why the route vanished in v1, and how to prevent it)
- **Materials:** unlit, opaque (blend mode Disabled/Normal with alpha 1), depth test and depth write on, two-sided. One material per color, created once.
- **No z-fighting:** nothing sits flush on the slab. Ribbon +0.4, coins +0.8, runner +1.2.
- **Render order:** slab 0, ribbon 10, coins, pins and runner 20, text 30, buttons 40.
- **One parent chain:** ribbon, coins, pins and runner are children of `MapPivot`. Never give them their own world transforms.
- **Test with markers first.** Before building the ribbon, place opaque magenta 2 cm cubes at the slab's 4 corners, at its center, and at route point 0. If all 6 show in the screenshot, the frame and materials are right. Then build the ribbon. Remove the markers before the final pass.

Colors (RGB 0–1, all alpha 1):

| Item | Color |
|---|---|
| Slab top | light warm gray (0.85, 0.83, 0.78) |
| Slab edge | mid gray (0.60, 0.60, 0.62) |
| Route ribbon | deep magenta (0.55, 0.00, 0.45) |
| Bridge sections of the ribbon | deep blue (0.05, 0.15, 0.55) |
| Coins | gold-orange (1.00, 0.65, 0.00), with a dark brown rim (0.35, 0.20, 0.00) |
| Runner | red (0.85, 0.05, 0.10) |
| Pins | gold (0.85, 0.60, 0.00), teal (0.00, 0.50, 0.50), red (0.75, 0.05, 0.05) |
| Map text and labels | near black (0.08, 0.08, 0.10) |
| HUD and panel text | white (1, 1, 1); state label gray (0.6, 0.6, 0.6) |
| Buttons | fill dark slate (0.12, 0.14, 0.18); label white; primary slot fill teal (0.00, 0.45, 0.50); highlight on hover with a bright cyan fill (0.20, 0.75, 0.85) |

## Controls strip (replaces the Debug panel)
| Slot | Label by state | Action |
|---|---|---|
| 1 (primary) | `Start run` in READY · `Collect` in a tour stop before the token · `Go` in a tour stop after the token, and in caution pauses · `Run again` in RUN_COMPLETE · dimmed `Running` in RUN_FORWARD | The obvious next step for that state |
| 2 | `Next stop` | Jump the runner to the next tour-stop pin (coins skipped, no points) and enter that stop. After Stop 3, jump to the finish. Does nothing during a stop. |
| 3 | `Wait 60 s` | During a tour stop, fast-forward the stop timer 60 s (tests the step-down). Dimmed elsewhere. |
| 4 | `Reset` | Back to READY, score and multiplier cleared, and re-snapshot `LayoutRoot` to the camera |

The token disc on the StopPanel is also pinchable, and pinching it does the same as `Collect`.

## Game logic (unchanged from v1 unless noted)
Split the code in two. `RunLogic` is a plain TS class with no scene objects: state, distance, score, multiplier, timers. `RunView` builds and updates objects from it. This makes the self-test possible.

States: `READY` → `RUN_FORWARD` ⇄ `PICKUP_EVENT` (300 ms overlay, never blocks) → `STOP_PAUSED` (caution or tour stop) → … → `RUN_COMPLETE`.
- **Pace:** the runner moves by distance along the route at about 82 m/s of route distance, so the full 7,428 m takes about 90 s.
- **Coins:** picked up only in `RUN_FORWARD`, when the runner passes their `distM`. Each one pops (scale up and fade, 300 ms) and adds 10 × the multiplier.
- **Caution pause:** entering a zone stops the runner and dims the coins ahead to 30%. The HUD shows the reason. Resume on `Go` or after 3 s.
- **Tour stop:** the runner stops at the pin and the StopPanel shows the token. `Collect` flies the token to the HUD and shows the tag for 4 s, adds `★`, and raises the multiplier one step. `Go` hides the panel and resumes the run. After Stop 3, the run continues to City Hall.
- **Multiplier:** 1x, 2x, 3x, capped at 3x. Stop 1 → 2x, Stop 2 → 3x, Stop 3 holds at 3x. Pauses never reset it. If a tour stop lasts more than 60 s without `Go`, drop one step (minimum 1x) and show `Rested · 2x` for 2 s, once per stop.
- **RUN_COMPLETE:** the StopPanel shows `Run complete`, `◎ 840`, `★ 3/3`, `Best 3x`, and slot 1 shows `Run again`.
- **HUD:** left shows `◎ score`, `Nx`, `★ n/3`. Right shows `Next: <stop>` (or `Done`), then the pause reason (`Stairs · slow down`, `Crossing · look up`, `Tour stop`), then the state label (`READY`, `RUN_FORWARD`, …, or a warning such as `ROUTE: fallback used`). The HUD shows in every state, since the state label lives there.

Events, from `route.json` (bake these into `RouteData.ts`):

| Event | Label | distM | Zone |
|---|---|---|---|
| Start | `Start` | 0 | |
| Stop 1 | `Brooklyn Bridge` | 1,020 | |
| Caution | `Stairs · slow down` | 1,836 | 1,796 to 1,876 |
| Stop 2 | `DUMBO` | 2,532 | |
| Caution | `Crossing · look up` | 3,516 | 3,476 to 3,556 |
| Stop 3 | `Doyers St` | 5,832 | |
| Finish | none | 7,428 | |

Tokens and tags (each tag line is 6 words or fewer):

| Stop | Token disc | Tag line 1 | Tag line 2 |
|---|---|---|---|
| 1 | gold | `Brooklyn Bridge` | `opened 1883` |
| 2 | teal | `DUMBO` | `factories to lofts` |
| 3 | red | `Doyers Street` | `Nom Wah since 1920` |

## Route data (defensive, unchanged rules)
- Generate `RouteData.ts` from `devpost/route.json`: every 2nd point (`distM`, `slabX`, `slabZ`, `bridge`), the events above, and the 40 coins (`distM`). Also include a hard-coded fallback of 10 waypoints copied from `route.json` (City Hall, Brooklyn Bridge Manhattan tower, mid-span, Brooklyn tower, bridge exit, DUMBO waterfront, Sands St, Manhattan Bridge mid-span, Doyers St, City Hall).
- On load, drop points with non-numeric values and consecutive duplicates. If fewer than 2 remain, use the fallback.
- Place everything by `distM` with interpolation, never by index. Clamp every index and every distance to its valid range.
- A stop that can't be placed still awards its token at the end of its segment, so the run always completes 3/3.
- Reaching the end of the route always triggers `RUN_COMPLETE`.
- Never throw. Show warnings on the HUD state label.

## Allowed in-lens strings (6 words or fewer each)
`Start run` · `Collect` · `Go` · `Running` · `Run again` · `Next stop` · `Wait 60 s` · `Reset` · `Start` · `Brooklyn Bridge` · `DUMBO` · `Doyers St` · `Stairs · slow down` · `Crossing · look up` · `Tour stop` · `Rested · 2x` · `Next: …` · `Done` · the token tag lines above · `Run complete` · `◎ n` · `nx` · `★ n/3` · `Best nx` · state labels and `ROUTE: fallback used`.

## Verification (layout passes are capped at 3)
**Layout report.** On frame 5 and after each Reset, print one Logger line per group: `MapPivot`, `HudLeft`, `HudRight`, `StopPanel`, `ControlsStrip`, and each button. Take the 8 corners of each group's bounds, run them through `camera.worldSpaceToScreenSpace`, and print the min and max (0–1).
- **Pass rule:** every group stays within 0.03–0.97 on both axes, and the map's box doesn't overlap the HUD or the controls strip.
- Also print the screen y of the map's far edge and its near edge. The far edge (Manhattan) must be higher on screen. If it isn't, flip the tilt sign.

**Preview screenshot.** In the Preview panel, choose the Spectacles device and turn on Interactive Preview. Don't move the camera. Take a screenshot. It must match the expected frame above:
- the whole loop visible, with the magenta route, 3 colored pins, gold coins and the red runner at Start
- the controls strip under the map, all 4 labels readable
- HUD text at the upper left and upper right
- nothing cut off at any edge
- no large translucent rectangles
- the magenta `SafeFrame` enclosing everything

**The 3 passes:**
1. Build to the numbers above, with the marker cubes. Report the layout lines and what the screenshot shows.
2. Fix only what failed, by changing `LAYOUT` constants. If content isn't in frame at all, set `HEAD_LOCK = true` first.
3. Final check with markers removed and `SHOW_SAFE_FRAME = false`.

If it still fails after pass 3, stop changing layout and report the layout lines and the screenshot. Don't keep iterating.

**Logic self-test (replaces LEAF).** A constant `SELF_TEST = true` runs a separate `RunLogic` instance headless on start and prints `SELFTEST PASS` or `SELFTEST FAIL: <reason>` for each case:
- (a) Start leads to RUN_FORWARD.
- (b) The first coin adds 10.
- (c) Caution at 1,836 m pauses, keeps the multiplier, and auto-resumes after 3 s.
- (d) Stop 1, Collect gives 2x and ★ 1/3.
- (e) Wait 60 s at a stop gives one step down only.
- (f) Stops 2 and 3 lead to 3x, held at the cap.
- (g) The end of the route leads to RUN_COMPLETE with ★ 3/3.
- (h) Corrupted route data (an empty list, and a stop index out of range) still completes 3/3, with the fallback warning set.
- (i) Every in-lens string is 6 words or fewer.

## Done criteria (checked in the preview)
1. On start, the preview shows the expected frame: the whole tilted map, the magenta route, 3 labeled pins, ~20 coins, the runner at Start, the controls strip below the map, and the HUD at both upper corners. The layout report passes.
2. Clicking `Start run` moves the runner. Each coin it passes pops and adds 10 × the multiplier. The HUD updates `◎`, `Nx`, `★ 0/3` and `Next: Brooklyn Bridge`.
3. At the stairs caution zone, the runner pauses, coins ahead dim, the HUD shows `Stairs · slow down`, and the multiplier holds. `Go` (or 3 s) resumes.
4. At each pin, the StopPanel shows the token. `Collect` (button or token) shows the tag for 4 s, updates `★`, and raises the multiplier (1x → 2x → 3x, then holds). `Go` resumes, and the pin shows as collected.
5. At a stop, `Wait 60 s` drops the multiplier one step and shows `Rested · 2x`, once per stop.
6. After Stop 3, the run ends at City Hall and the summary shows coins, `★ 3/3` and `Best 3x`. `Run again` and `Reset` both return to READY.
7. `Next stop` reaches each stop in order. The HUD state label always matches the state.
8. All self-test lines print PASS.
9. Every in-lens string is 6 words or fewer, nothing covers the map, and no element touches the screen edge.

## What NOT to do
- Don't put anything at positive Z, or mix world and camera-local positions.
- Don't use UI Kit buttons or any large translucent quad. Don't make any button bigger than 8 × 3 cm.
- Don't put a Debug column or any panel far to the side. Everything stays inside ±20° × ±8°.
- Don't use white or light colors on the light slab, or transparent materials for the route, coins or pins.
- Don't place map content flush on the slab, or outside `MapPivot`.
- Don't install, import or run Leaf. Don't write LEAF tests.
- Don't use physics bodies or poke buttons for input.
- Don't hand-place objects in the scene. Delete or disable the v1 objects (`Slab`, `ReadyPanel`, `HUD`, `DebugPanel`, and any UI Kit buttons).
- Don't change layout more than 3 passes, and don't change several constants at once without a new layout report.
- Don't add back dive-in scenes, the More card, or extra Debug buttons until all done criteria pass.

## Build order
1. Clean the scene, then add `LayoutRoot` with the camera snapshot, the `SafeFrame` and the marker cubes. **Layout pass 1** checks these alone.
2. Add the slab, ribbon, pins, coins and runner.
3. Add the controls strip and HUD, then the layout report.
4. Add `RunLogic` (port the v1 logic if `Assets/Scripts/BridgeRun.ts` has it, but none of its layout) and the self-test.
5. Wire the buttons, the StopPanel and the summary.
6. Layout passes 2 and 3, then remove the markers and the safe frame.

## Out of scope
Live GPS, first-person stop scenes, the More card, crowd sensing, sounds beyond a simple chime (optional), voice, more than 3 stops, saving runs, and real-glasses comfort tuning.
