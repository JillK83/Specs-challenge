# Bridge & Boroughs Coin Run

An AR running experience for Spectacles. A tilted route map floats in front of you showing the full 7.4 km Brooklyn Bridge → DUMBO → Manhattan Bridge → Doyers St loop. A red dot tracks your progress, coins pop as you pass them, and a score and multiplier build in the HUD. At each of three tour stops, a token panel appears with a short fact about the place.

## Links

- Demo video: https://vimeo.com/1253170592
- Devpost: https://devpost.com/software/run-field

(Add 2 screenshots here: the Stop 1 panel and the finish summary.)

## How to run it

No Spectacles hardware is needed.

1. Install Lens Studio 5.23.2.
2. Open this project folder in Lens Studio.
3. In the Preview panel, pick the Plane interactive preview.
4. Wait for TypeScript to compile and check that the Logger ends with `[BridgeRun] SELF-TEST 9/9 PASS`.
5. Click the main button to start the run. At each stop, click Collect, then Go.

Use Next stop to skip ahead while testing.

## Requirements

- Lens Studio 5.23.2
- SpectaclesInteractionKit 0.18.0
- No other packages. Do not install Leaf or AiPreviewAgent, because they break the project's compile.

## Stack

- **Platform:** Spectacles (2024), Lens Studio
- **Language:** TypeScript (ES2021)
- **Packages:** SpectaclesInteractionKit 0.18.0

## Project structure

```
Assets/Scripts/
  BridgeRun.ts     — main component; scene layout, HUD, rendering, button wiring
  RunLogic.ts      — headless game logic; state machine, scoring, coins, stops
  RouteData.ts     — 620 GPS waypoints, coin positions, stop events
devpost/
  route.gpx        — original GPS track
  route.json       — parsed route with distM, slabX/Z, bridge flag per point
  design-brief.md  — product intent and done criteria
tools/
  clean_route.py   — optional Douglas-Peucker route simplifier
```

## State machine

```
READY → RUN_FORWARD → STOP_PAUSED ↔ RUN_FORWARD → RUN_COMPLETE
```

| State | Primary button |
|---|---|
| READY | Start run |
| RUN_FORWARD | Running (dimmed) |
| STOP_PAUSED (uncollected) | Collect |
| STOP_PAUSED (collected) | Go |
| RUN_COMPLETE | Run again |

## Controls

- **Primary (pinch):** Start / Collect / Go / Run again
- **Next stop:** jump to next stop (debug, no points)
- **Wait 60 s:** fast-forward stop timer; costs one multiplier step
- **Reset:** return to READY

## Route

7,427.6 m · 620 waypoints · ~12 m avg spacing

| Stop | Location | Color |
|---|---|---|
| 1 | Brooklyn Bridge | Orange |
| 2 | DUMBO | Teal |
| 3 | Doyers St | Pink |

Finish at City Hall Park.

## Self-tests

9 headless tests run in `onAwake()` with no editor or preview required. All 9 must print `SELFTEST PASS` and the final line must read `[BridgeRun] SELF-TEST 9/9 PASS`.

```
(a) start → RUN_FORWARD
(b) first coin adds 10
(c) caution pauses and auto-resumes
(d) Stop 1 collect → 2x ★1/3
(e) wait60s drops multiplier once
(f) after 3 stops mult=3 (cap 3)
(g) end → RUN_COMPLETE ★3/3
(h) fallback route: warning=true complete=true
(i) all display strings ≤6 words
```

## Design choices

Run Field is built around keeping a runner's eyes up. The map is small and semi-transparent so the real path stays visible. Text is six words or fewer and bright. There is one main control, so a single pinch is all a runner needs. Caution zones pause the run and say "look up". Everything sits inside the Spectacles safe display area, about 20° wide by 8° tall.

## Known limits

- The preview simulates a runner at a steady pace. There is no live GPS yet.
- The Next stop, Wait 60 s and Reset buttons are for demos and testing.
- Lens Studio can't show a photo or video behind a Spectacles preview, so the demo video blends the preview over real footage.
- Not yet tested on Spectacles hardware.

## What's next

- Turn-by-turn cues such as "bear left", keyed to the route
- Tap a pin to open a stop's story
- More cities and routes
- Real GPS, replacing the simulated runner
- Testing on Spectacles hardware while running

## Credits

- Route: my own run, recorded with On The Go Map and cleaned into route.json.
- Photos and video: my own.
- Built with Lens Studio and Claude Code. AI helped write the code, the design brief and the tests, and I directed the design and checked the results.

## License

[MIT, or your choice]

