---
status: approved
---

# Design brief: Bridge & Boroughs Coin Run

## The one spatial moment
Running the Brooklyn Bridge–DUMBO–Manhattan Bridge–Chinatown loop, a tilted route map floats in front of me showing the whole loop at once. A red dot tracks my progress, coins pop as I pass them, and a score and multiplier build in the HUD corners. At each of three tour stops, a token panel appears beside the map with a short fact about the place.

## Why it belongs on glasses
- Uses: draws in the world (the map is a spatial object I move through, not a screen I hold), leaves your body free (hands-free running, eyes forward for the route)
- Why it's better than the phone or laptop version: you can't hold your phone while running. The map sits in space in front of you and you navigate by looking, not by holding.

## Product or overlay
- Type: product — the virtual map, game and scoring are the experience; the real route is run through separately
- What the real version would sense: GPS location, to advance the runner dot and trigger coins, caution zones and stops
- Stand-in for the preview: a simulated runner that advances automatically along the route at a steady pace (~90 seconds for the full 7,428 m loop at 1x speed). The dot drives everything — coins, caution zones, stops, multiplier — by distance along the route. A speed toggle (1x / 3x) and jump buttons (`Next stop`, `Wait 60 s`, `Reset`) let every mechanic be tested without waiting. No GPS is needed in the preview; real GPS is a straight substitution later.

## Where things live
- Where the user is looking during the main task: forward and slightly down at the tilted map floating in the center of view
- **Route map (MapPivot):** tilted 55° (far edge up toward the viewer), center at (0, 1, −120) in LayoutRoot space, slab 42 × 28 cm, whole loop visible at once
- **HUD left:** coins, multiplier, stops visited — upper left of map, at (−31, 8, −120)
- **HUD right:** next stop name, state label — upper right, at (31, 8, −120)
- **Stop panel:** token disc + 2-line tag — right side, at (31, −4, −118), shown only during stops and summary
- **Controls strip:** 4 small buttons, center-bottom of the frame, at (0, −13, −110) — primary action | Next stop | Wait 60 s | Reset
- All content inside a safe box of ±20° × ±8° from center. Nothing at positive Z.

## Hands and input
- **Primary action (slot 1):** pinch button — `Start run` in READY, `Collect` at a stop before token, `Go` after token and in caution pauses, `Run again` in RUN_COMPLETE, dimmed `Running` during RUN_FORWARD
- **Next stop (slot 2):** pinch to skip to the next tour stop (debug jump, no points)
- **Wait 60 s (slot 3):** pinch to fast-forward the stop timer 60 s, dimmed outside stops
- **Reset (slot 4):** pinch to return to READY, score and multiplier cleared
- **Collect token:** also pinchable directly on the token disc in the stop panel
- Buttons are small custom boxes (8 × 3 cm) with SIK `Interactable` + box collider. No UI Kit. No large translucent quads.

## When things show
- Route map, HUD, controls strip: always visible in every state
- Stop panel (token + tag): appears when the runner reaches a tour stop; hides after `Go` or when the run resumes
- Caution message in HUD right: shows when the runner enters a caution zone; hides on `Go` or after 3 seconds
- Summary (in stop panel): appears after Stop 3 when the route finishes at City Hall
- Coins ahead of a caution zone: dim to 30% while the caution pause is active
- Out-of-view alert: none in this version

## Done criteria
Each can be checked in Lens Studio's preview with no glasses.

1. On start, the preview shows the whole tilted map, the magenta route, 3 labeled stop pins, 40 gold coins, the red runner at Start, the controls strip below the map, and HUD text at both upper corners. Everything is inside the narrow view. Nothing covers the map.
2. `Start run` moves the runner dot. As it passes each coin, the coin pops and the score goes up by 10 × the multiplier. The HUD shows `◎`, `Nx`, `★ 0/3`, and `Next: Brooklyn Bridge`.
3. At the stairs caution zone, the runner pauses, coins ahead dim, the HUD shows `Stairs · slow down`, and the multiplier holds. `Go` or 3 seconds resumes the run.
4. At each of the 3 stops, the stop panel shows the token disc. `Collect` (button or token) shows the 2-line tag for 4 seconds, adds `★`, and raises the multiplier (1x → 2x → 3x, then holds). `Go` resumes the run and the pin shows as collected.
5. At a stop, `Wait 60 s` drops the multiplier one step and shows `Rested · 2x` once per stop.
6. After Stop 3, the run ends at City Hall and the summary shows coins, `★ 3/3`, and `Best 3x`. `Run again` and `Reset` both return to READY.
7. `Next stop` reaches each stop in order. The HUD state label always matches the current state.
8. All self-test lines (cases a–i) print PASS in the Logger.
9. Every in-lens string is 6 words or fewer. No element touches the screen edge.

## Out of scope (first build)
- Live GPS (simulated runner is the stand-in; swapping in GPS is a later substitution)
- First-person "dive-in" stop scenes (shown in mocks — not in this build)
- The "More" card (shown in mocks — not in this build)
- Voice commands
- Photo capture (stretch goal, not required for done criteria)
- Sound (stretch goal, not required for done criteria)
- Saving run history
- Real-glasses comfort tuning
- More than 3 stops

## Risks and open questions
- The map shows a 4.6-mile loop in a narrow field of view — label sizes and route ribbon width may need tuning after a first preview screenshot. Marked "feel unproven" until seen on glasses.
- The simulated runner completes the loop in ~90 seconds. Real GPS would use actual running pace. The game logic is intentionally decoupled from the input source so this substitution is clean.

## Build notes for CLAD
- **`devpost/design-brief-v2.md` is the authoritative source for all implementation details:** coordinate frame (`LayoutRoot`, camera snapshot, negative Z), exact layout positions and sizes, colors, materials, render order, route data generation (`RouteData.ts` from `devpost/route.json`), game logic (`RunLogic` / `RunView` split), state machine, event table, in-lens string list, verification passes, build order, and all "What NOT to do" rules. Follow it exactly.
- **`devpost/mocks/` (route-options-mock.png, route-to-stop-mock.png) are for style and color reference only.** The dive-in stop scenes and More card shown in the mocks are out of scope for this build. Do not implement them.
- Route data is in `devpost/route.json` and `devpost/route.gpx`. Bake it into `RouteData.ts` as described in v2 (every 2nd point with `distM`, `slabX`, `slabZ`, `bridge`; events; 40 coins; 10-point fallback).
- Build for SPECS, demonstrated in Lens Studio's preview only. No SPECS device is available.
- Use SIK `Interactable` + box colliders for buttons. No UI Kit buttons. No large translucent quads.
- Self-test replaces LEAF. Run a headless `RunLogic` self-test (cases a–i from v2) on start and print `SELFTEST PASS` or `SELFTEST FAIL: <reason>` for each case to the Logger. Do not install, import or reference the LEAF package.
- Do not throw. Show warnings on the HUD state label (`ROUTE: fallback used`).
- Get the basic flow working first, then add detail.

## After the build: judge it
This part is for you, after CLAD finishes.

1. **Does it work?** Ask your agent which self-test cases (a–i) passed and which done criteria have no automated check.
2. **Walk around it.** Open Interactive Preview. WASD to move, Q/E up and down, right-drag to look. Click = pinch. Stand where a runner would and look at the map.
3. **Ask the three questions.**
   - Does it use what I'm looking at?
   - Does it put something in my space, where it belongs?
   - Does it free my hands or let me keep my eyes up?
   - Would it be just as good on a phone? If so, what would make it need the glasses?
4. **Check comfort.**
   - Everything I need is in view during the main task. Nothing sits at the edges, behind me, or stuck to my face.
   - Every control is within reach.
   - Text reads easily from where I stand.
   - Things show when needed and get out of the way.
5. **Label what you know.** Write "logic proven" next to anything the self-test and preview confirm working, and "feel unproven" next to anything only real glasses could answer (comfort over time, real hand tracking, real GPS triggering).
6. **Fix with design notes, not code.** Tell your agent what to change in design terms — "Move the stop panel 5 cm lower, make the Go button wider." If a fix takes under a minute, nudge it yourself in the scene.
7. **Submit.** Record a video under 3 minutes of your Lens in the preview, public on YouTube. Make your repo public with your Lens Studio project and this `devpost/` folder. Details: https://learn-specs.devpost.com/resources
