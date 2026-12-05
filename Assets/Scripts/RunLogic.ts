import {
  WAYPOINTS, FALLBACK_WAYPOINTS, COINS, EVENTS, ROUTE_LENGTH_M,
  Waypoint, CoinDef, EventDef,
} from './RouteData';

export enum RunState {
  READY = 'READY',
  RUN_FORWARD = 'RUN_FORWARD',
  STOP_PAUSED = 'STOP_PAUSED',
  RUN_COMPLETE = 'RUN_COMPLETE',
}

export interface CoinState {
  def: CoinDef;
  collected: boolean;
  popping: boolean;
  popTimer: number;
}

export interface StopState {
  eventIdx: number;
  collected: boolean;
  tokenActive: boolean;
  tagTimer: number;
  enterTime: number;
  waitApplied: boolean;
}

export interface CautionState {
  eventIdx: number;
  paused: boolean;
  pauseTimer: number;
  resumed: boolean;
}

export const RUNNER_SPEED = 82; // m/s route distance
const CAUTION_AUTO_RESUME_S = 3;
const TAG_SHOW_S = 4;
const WAIT_S = 60;

export class RunLogic {
  state: RunState = RunState.READY;
  distM: number = 0;
  score: number = 0;
  multiplier: number = 1;
  bestMultiplier: number = 1;
  stopsCollected: number = 0;
  simTime: number = 0;

  coins: CoinState[] = [];
  stops: StopState[] = [];
  cautions: CautionState[] = [];

  activeCautionIdx: number = -1;
  activeStopIdx: number = -1;

  hudCautionLabel: string = '';
  nextStopLabel: string = '';
  rested: string = '';
  warningMsg: string = '';

  private waypoints: Waypoint[];

  constructor(overrideWaypoints?: Waypoint[]) {
    this.waypoints = this.validateWaypoints(overrideWaypoints ?? WAYPOINTS);
    this.initCoins();
    this.initStops();
    this.initCautions();
    this.updateNextStopLabel();
  }

  private validateWaypoints(wps: Waypoint[]): Waypoint[] {
    const valid = wps.filter(
      p =>
        typeof p.distM === 'number' &&
        !isNaN(p.distM) &&
        typeof p.slabX === 'number' &&
        !isNaN(p.slabX) &&
        typeof p.slabZ === 'number' &&
        !isNaN(p.slabZ)
    );
    const deduped: Waypoint[] = [];
    for (const p of valid) {
      if (!deduped.length || deduped[deduped.length - 1].distM !== p.distM) {
        deduped.push(p);
      }
    }
    if (deduped.length < 2) {
      this.warningMsg = 'ROUTE: fallback used';
      return FALLBACK_WAYPOINTS.slice();
    }
    return deduped;
  }

  private initCoins(): void {
    this.coins = COINS.map(c => ({def: c, collected: false, popping: false, popTimer: 0}));
  }

  private initStops(): void {
    this.stops = EVENTS.filter(e => e.type === 'stop').map((e, _i) => ({
      eventIdx: EVENTS.indexOf(e),
      collected: false,
      tokenActive: false,
      tagTimer: 0,
      enterTime: 0,
      waitApplied: false,
    }));
  }

  private initCautions(): void {
    this.cautions = EVENTS.filter(e => e.type === 'caution').map(e => ({
      eventIdx: EVENTS.indexOf(e),
      paused: false,
      pauseTimer: 0,
      resumed: false,
    }));
  }

  start(): void {
    if (this.state !== RunState.READY) return;
    this.state = RunState.RUN_FORWARD;
    this.updateNextStopLabel();
  }

  update(dt: number): void {
    this.simTime += dt;
    if (this.state === RunState.RUN_FORWARD) {
      this.distM = Math.min(this.distM + RUNNER_SPEED * dt, ROUTE_LENGTH_M);
      this.checkCoins();
      this.checkCautions();
      this.checkStops();
      this.checkFinish();
    } else if (this.state === RunState.STOP_PAUSED) {
      this.updatePaused(dt);
    }
    for (const c of this.coins) {
      if (c.popping) {
        c.popTimer += dt;
        if (c.popTimer >= 0.3) c.popping = false;
      }
    }
  }

  private checkCoins(): void {
    for (const c of this.coins) {
      if (!c.collected && this.distM >= c.def.distM) {
        c.collected = true;
        c.popping = true;
        c.popTimer = 0;
        this.score += 10 * this.multiplier;
        if (this.multiplier > this.bestMultiplier) this.bestMultiplier = this.multiplier;
      }
    }
  }

  private checkCautions(): void {
    for (let i = 0; i < this.cautions.length; i++) {
      const c = this.cautions[i];
      if (c.resumed) continue;
      const ev = EVENTS[c.eventIdx];
      const zStart = ev.zoneStartM ?? ev.distM - 40;
      const zEnd = ev.zoneEndM ?? ev.distM + 40;
      if (!c.paused && this.distM >= zStart && this.distM <= zEnd) {
        c.paused = true;
        c.pauseTimer = 0;
        this.activeCautionIdx = i;
        this.state = RunState.STOP_PAUSED;
        this.hudCautionLabel = ev.label;
        return;
      }
    }
  }

  private checkStops(): void {
    for (let i = 0; i < this.stops.length; i++) {
      const s = this.stops[i];
      if (s.collected || s.tokenActive) continue;
      const ev = EVENTS[s.eventIdx];
      if (this.distM >= ev.distM) {
        s.tokenActive = true;
        this.activeStopIdx = i;
        this.state = RunState.STOP_PAUSED;
        s.enterTime = this.simTime;
        s.waitApplied = false;
        this.hudCautionLabel = 'Tour stop';
        this.updateNextStopLabel();
        return;
      }
    }
  }

  private checkFinish(): void {
    if (this.distM >= ROUTE_LENGTH_M) {
      // Award any uncollected stops
      for (let i = 0; i < this.stops.length; i++) {
        const s = this.stops[i];
        if (!s.collected) {
          s.collected = true;
          this.stopsCollected++;
          this.multiplier = Math.min(3, this.multiplier + 1);
          if (this.multiplier > this.bestMultiplier) this.bestMultiplier = this.multiplier;
        }
      }
      this.state = RunState.RUN_COMPLETE;
      this.hudCautionLabel = '';
      this.updateNextStopLabel();
    }
  }

  private updatePaused(dt: number): void {
    this.rested = '';
    if (this.activeStopIdx >= 0) {
      const s = this.stops[this.activeStopIdx];
      if (!s.waitApplied && this.simTime - s.enterTime >= WAIT_S) {
        s.waitApplied = true;
        this.multiplier = Math.max(1, this.multiplier - 1);
        this.rested = 'Rested · ' + this.multiplier + 'x';
      }
      if (s.tagTimer > 0) {
        s.tagTimer -= dt;
        if (s.tagTimer < 0) s.tagTimer = 0;
      }
    }
    if (this.activeCautionIdx >= 0) {
      const c = this.cautions[this.activeCautionIdx];
      if (c.paused) {
        c.pauseTimer += dt;
        if (c.pauseTimer >= CAUTION_AUTO_RESUME_S) this.resumeFromCaution();
      }
    }
  }

  go(): void {
    if (this.state !== RunState.STOP_PAUSED) return;
    if (this.activeCautionIdx >= 0) {
      this.resumeFromCaution();
    } else if (this.activeStopIdx >= 0) {
      this.resumeFromStop();
    }
  }

  private resumeFromCaution(): void {
    if (this.activeCautionIdx >= 0) {
      this.cautions[this.activeCautionIdx].resumed = true;
      this.cautions[this.activeCautionIdx].paused = false;
    }
    this.activeCautionIdx = -1;
    this.hudCautionLabel = '';
    this.state = RunState.RUN_FORWARD;
  }

  private resumeFromStop(): void {
    this.activeStopIdx = -1;
    this.hudCautionLabel = '';
    this.state = RunState.RUN_FORWARD;
    this.updateNextStopLabel();
  }

  collectToken(): void {
    if (this.state !== RunState.STOP_PAUSED || this.activeStopIdx < 0) return;
    const s = this.stops[this.activeStopIdx];
    if (s.collected) return;
    s.collected = true;
    s.tagTimer = TAG_SHOW_S;
    this.stopsCollected++;
    this.multiplier = Math.min(3, this.multiplier + 1);
    if (this.multiplier > this.bestMultiplier) this.bestMultiplier = this.multiplier;
    this.updateNextStopLabel();
  }

  nextStop(): void {
    if (this.state === RunState.STOP_PAUSED) return;
    if (this.state === RunState.READY) this.state = RunState.RUN_FORWARD;
    if (this.state !== RunState.RUN_FORWARD) return;
    for (let i = 0; i < this.stops.length; i++) {
      const s = this.stops[i];
      if (!s.collected && !s.tokenActive) {
        const ev = EVENTS[s.eventIdx];
        this.distM = ev.distM;
        s.tokenActive = true;
        this.activeStopIdx = i;
        this.state = RunState.STOP_PAUSED;
        s.enterTime = this.simTime;
        s.waitApplied = false;
        this.hudCautionLabel = 'Tour stop';
        this.updateNextStopLabel();
        return;
      }
    }
    this.distM = ROUTE_LENGTH_M;
    this.checkFinish();
  }

  wait60s(): void {
    if (this.state !== RunState.STOP_PAUSED || this.activeStopIdx < 0) return;
    const s = this.stops[this.activeStopIdx];
    if (s.waitApplied) return;
    s.waitApplied = true;
    this.multiplier = Math.max(1, this.multiplier - 1);
    this.rested = 'Rested · ' + this.multiplier + 'x';
  }

  reset(): void {
    this.state = RunState.READY;
    this.distM = 0;
    this.score = 0;
    this.multiplier = 1;
    this.bestMultiplier = 1;
    this.stopsCollected = 0;
    this.simTime = 0;
    this.activeCautionIdx = -1;
    this.activeStopIdx = -1;
    this.hudCautionLabel = '';
    this.rested = '';
    this.warningMsg = '';
    this.initCoins();
    this.initStops();
    this.initCautions();
    this.updateNextStopLabel();
  }

  private updateNextStopLabel(): void {
    if (this.state === RunState.RUN_COMPLETE) {
      this.nextStopLabel = 'Done';
      return;
    }
    for (const s of this.stops) {
      if (!s.collected) {
        const ev = EVENTS[s.eventIdx];
        this.nextStopLabel = 'Next: ' + ev.label;
        return;
      }
    }
    this.nextStopLabel = 'Done';
  }

  interpolateRoute(distM: number): {slabX: number; slabZ: number; bridge: boolean} {
    const wps = this.waypoints;
    if (!wps.length) return {slabX: 0, slabZ: 0, bridge: false};
    const clamped = Math.max(0, Math.min(distM, wps[wps.length - 1].distM));
    let lo = 0;
    let hi = wps.length - 2;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (wps[mid].distM <= clamped) lo = mid;
      else hi = mid - 1;
    }
    const p0 = wps[lo];
    const p1 = wps[Math.min(wps.length - 1, lo + 1)];
    const range = p1.distM - p0.distM;
    const t = range > 0 ? (clamped - p0.distM) / range : 0;
    return {
      slabX: p0.slabX + (p1.slabX - p0.slabX) * t,
      slabZ: p0.slabZ + (p1.slabZ - p0.slabZ) * t,
      bridge: t < 0.5 ? p0.bridge : p1.bridge,
    };
  }

  getCautionEndDist(): number {
    if (this.activeCautionIdx < 0) return -1;
    const ev = EVENTS[this.cautions[this.activeCautionIdx].eventIdx];
    return ev.zoneEndM ?? ev.distM + 40;
  }
}
