import {Interactable} from 'SpectaclesInteractionKit.lspkg/Components/Interaction/Interactable/Interactable';
import {RunLogic, RunState, RUNNER_SPEED} from './RunLogic';
import {EVENTS, STOPS, WAYPOINTS, COINS, ROUTE_LENGTH_M} from './RouteData';

// ─── build flags ───────────────────────────────────────────────────────────
const SELF_TEST = true;
const SHOW_SAFE_FRAME = true;
const HEAD_LOCK = false;
const SHOW_DEMO_CONTROLS = true; // show Next stop / Wait 60 s / Reset pills
const TOTAL_MI = (ROUTE_LENGTH_M / 1609.34).toFixed(1);

// ─── layout (all in LayoutRoot space, cm) ──────────────────────────────────
const L = {
  MAP_X: -14, MAP_Y: 2, MAP_Z: -120,
  MAP_TILT: 55 * (Math.PI / 180),
  SLAB_W: 42, SLAB_D: 28, SLAB_T: 1,
  ROUTE_SCALE: 20,
  COIN_Y: 0.8, COIN_R: 0.5, COIN_T: 0.3,
  RUNNER_Y: 0.5, RUNNER_S: 0.8,
  RIB_W: 0.17,
  RIB_Y_LAND: 0.4, RIB_Y_BRIDGE: 1.0,
  PIN_BALL: 0.7, PIN_STEM_W: 0.15, PIN_H: 2.5,
  HUD_L_X: -26, HUD_L_Y: 11, HUD_L_Z: -120,
  HUD_R_X: 18, HUD_R_Y: 7, HUD_R_Z: -120,
  STOP_X: 18, STOP_Y: 0.5, STOP_Z: -118,
  CTRL_Y: -13.5, CTRL_Z: -110,
  BTN_W: 10, BTN_H: 3, BTN_T: 0.4,
  PRIMARY_X: -14,
  SEC_XS: [-3, 5, 13] as number[],
  SEC_W: 6, SEC_H: 2.5,
  SAFE_W: 87.4, SAFE_H: 33.8,
  PILL_Y: 6.8,
};

// ─── colors ────────────────────────────────────────────────────────────────
function c4(r: number, g: number, b: number, a: number = 1): vec4 {
  return new vec4(r, g, b, a);
}
const C = {
  SLAB_TOP: c4(0.90, 0.88, 0.82),
  SLAB_EDGE: c4(0.72, 0.70, 0.65),
  RIVER: c4(0.52, 0.76, 0.92),
  RIB: c4(0.851, 0.275, 0.937),
  RIB_BRIDGE: c4(0.851, 0.275, 0.937),
  COIN: c4(1.00, 0.72, 0.05),
  RUNNER: c4(1.0, 0.231, 0.188),
  WHITE: c4(1, 1, 1),
  PIN: [c4(0.95, 0.55, 0.00), c4(0.00, 0.62, 0.72), c4(0.90, 0.25, 0.65)] as vec4[],
  PIN_COLLECTED: c4(0.20, 0.85, 0.30),
  MAP_TEXT: c4(0.08, 0.08, 0.10),
  HUD_TEXT: c4(1, 1, 1),
  STATE_TEXT: c4(0.6, 0.6, 0.6),
  BTN_FILL: c4(0.12, 0.14, 0.18),
  BTN_PRIMARY: c4(0.00, 0.45, 0.50),
  BTN_LABEL: c4(1, 1, 1),
  BTN_DIM: c4(0.42, 0.42, 0.48),
  BTN_TEXT_DIM: c4(1, 1, 1, 0.45),
  SAFE: c4(1, 0, 1),
  TOKEN: [c4(0.95, 0.55, 0.00), c4(0.00, 0.62, 0.72), c4(0.90, 0.25, 0.65)] as vec4[],
};

// ─── text sizes (size / 43.886 ≈ cap height cm) ────────────────────────────
const TS = {
  HUD: 62,       // ≈1.4 cm
  HUD_STATE: 40, // ≈0.9 cm
  MAP_LBL: 44,   // ≈1.0 cm
  TAG: 53,       // ≈1.2 cm
  BTN: 48,       // ≈1.1 cm
};

// ─── ui string registry (all ≤6 words) ────────────────────────────────────
const UI_STRINGS = [
  'Start run', 'Collect', 'Go', 'Running', 'Run again',
  'Next stop', 'Wait 60 s', 'Reset',
  'Start', 'BK Bridge', 'DUMBO', 'Doyers St',
  'Stairs · slow down', 'Crossing · look up',
  'Run complete', 'Run complete!', 'ROUTE: fallback used',
  'Cross Brooklyn Bridge', 'Toward DUMBO', 'Cross Manhattan Bridge', 'Toward Doyers St',
  'Finish at City Hall',
  'Near: BK Bridge', 'Near: DUMBO', 'Near: Doyers St',
  'BK Bridge', 'opened 1883',
  'DUMBO', 'factories to lofts',
  'Doyers St', 'Nom Wah since 1920',
  'Rested · 1x', 'Rested · 2x', 'Rested · 3x',
  'Next stop', 'Wait 60 s', 'Reset',
];

// ─── material from bootstrap ───────────────────────────────────────────────
const BASE_MAT = requireAsset('../Materials/BridgeFlat.mat') as Material | null;

// ─── material cache ────────────────────────────────────────────────────────
const matCache: {[key: string]: Material} = {};
function mat(key: string, r: number, g: number, b: number): Material | null {
  if (!BASE_MAT) return null;
  if (!matCache[key]) {
    const m = BASE_MAT.clone();
    m.mainPass.baseColor = new vec4(r, g, b, 1);
    m.mainPass.blendMode = BlendMode.Disabled;
    m.mainPass.twoSided = true;
    m.mainPass.depthTest = true;
    m.mainPass.depthWrite = true;
    matCache[key] = m;
  }
  return matCache[key];
}
function matFromVec(key: string, col: vec4): Material | null {
  return mat(key, col.x, col.y, col.z);
}
function matAlpha(col: vec4): Material | null {
  if (!BASE_MAT) return null;
  const m = BASE_MAT.clone();
  m.mainPass.baseColor = col;
  m.mainPass.blendMode = BlendMode.Normal;
  m.mainPass.twoSided = true;
  m.mainPass.depthTest = true;
  m.mainPass.depthWrite = false;
  return m;
}

// ─── mesh helpers ─────────────────────────────────────────────────────────
function buildBox(hw: number, hh: number, hd: number): RenderMesh {
  const mb = new MeshBuilder([{name: 'position', components: 3}]);
  mb.topology = MeshTopology.Triangles;
  mb.indexType = MeshIndexType.UInt16;
  mb.appendVerticesInterleaved([
    // front (+Z)
    -hw, -hh,  hd,  hw, -hh,  hd,  hw,  hh,  hd, -hw,  hh,  hd,
    // back (-Z)
    -hw, -hh, -hd,  hw, -hh, -hd,  hw,  hh, -hd, -hw,  hh, -hd,
    // top (+Y)
    -hw,  hh, -hd,  hw,  hh, -hd,  hw,  hh,  hd, -hw,  hh,  hd,
    // bottom (-Y)
    -hw, -hh, -hd,  hw, -hh, -hd,  hw, -hh,  hd, -hw, -hh,  hd,
    // left (-X)
    -hw, -hh, -hd, -hw,  hh, -hd, -hw,  hh,  hd, -hw, -hh,  hd,
    // right (+X)
     hw, -hh, -hd,  hw,  hh, -hd,  hw,  hh,  hd,  hw, -hh,  hd,
  ]);
  mb.appendIndices([
    0,1,2, 0,2,3,
    4,6,5, 4,7,6,
    8,9,10, 8,10,11,
    12,14,13, 12,15,14,
    16,17,18, 16,18,19,
    20,22,21, 20,23,22,
  ]);
  mb.updateMesh();
  return mb.getMesh();
}

function addBox(
  parent: SceneObject, name: string,
  x: number, y: number, z: number,
  hw: number, hh: number, hd: number,
  color: vec4, renderOrder: number
): SceneObject {
  const obj = global.scene.createSceneObject(name);
  obj.setParent(parent);
  obj.getTransform().setLocalPosition(new vec3(x, y, z));
  const vis = obj.createComponent('RenderMeshVisual') as RenderMeshVisual;
  vis.mesh = buildBox(hw, hh, hd);
  const m = matFromVec(color.x + ',' + color.y + ',' + color.z, color);
  if (m) vis.mainMaterial = m;
  vis.setRenderOrder(renderOrder);
  return obj;
}

// ─── disc mesh helper ─────────────────────────────────────────────────────
function buildDisc(r: number, segments: number = 24): RenderMesh {
  const mb = new MeshBuilder([{name: 'position', components: 3}]);
  mb.topology = MeshTopology.Triangles;
  mb.indexType = MeshIndexType.UInt16;
  const verts: number[] = [0, 0, 0];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * 2 * Math.PI;
    verts.push(r * Math.cos(a), r * Math.sin(a), 0);
  }
  mb.appendVerticesInterleaved(verts);
  const idx: number[] = [];
  for (let i = 0; i < segments; i++) {
    idx.push(0, 1 + i, 1 + (i + 1) % segments);
  }
  mb.appendIndices(idx);
  mb.updateMesh();
  return mb.getMesh();
}

function addDisc(
  parent: SceneObject, name: string,
  x: number, y: number, z: number,
  r: number, color: vec4, renderOrder: number
): SceneObject {
  const obj = global.scene.createSceneObject(name);
  obj.setParent(parent);
  obj.getTransform().setLocalPosition(new vec3(x, y, z));
  const vis = obj.createComponent('RenderMeshVisual') as RenderMeshVisual;
  vis.mesh = buildDisc(r, 24);
  const m = matFromVec(color.x + ',' + color.y + ',' + color.z, color);
  if (m) vis.mainMaterial = m;
  vis.setRenderOrder(renderOrder);
  return obj;
}

// ─── flat slab disc helper (XZ plane, facing +Y) ──────────────────────────
function buildDiscFlat(r: number, segments: number = 24): RenderMesh {
  const mb = new MeshBuilder([{name: 'position', components: 3}]);
  mb.topology = MeshTopology.Triangles;
  mb.indexType = MeshIndexType.UInt16;
  const verts: number[] = [0, 0, 0];
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * 2 * Math.PI;
    verts.push(r * Math.cos(a), 0, r * Math.sin(a));
  }
  mb.appendVerticesInterleaved(verts);
  const idx: number[] = [];
  for (let i = 0; i < segments; i++) {
    idx.push(0, 1 + i, 1 + (i + 1) % segments);
  }
  mb.appendIndices(idx);
  mb.updateMesh();
  return mb.getMesh();
}

function addDiscFlat(
  parent: SceneObject, name: string,
  x: number, y: number, z: number,
  r: number, color: vec4, renderOrder: number
): SceneObject {
  const obj = global.scene.createSceneObject(name);
  obj.setParent(parent);
  obj.getTransform().setLocalPosition(new vec3(x, y, z));
  const vis = obj.createComponent('RenderMeshVisual') as RenderMeshVisual;
  vis.mesh = buildDiscFlat(r, 24);
  const m = matFromVec(color.x + ',' + color.y + ',' + color.z, color);
  if (m) vis.mainMaterial = m;
  vis.setRenderOrder(renderOrder);
  return obj;
}

// ─── route ribbon builder ─────────────────────────────────────────────────

// Pre-compute all waypoint screen positions once. Return-path waypoints that
// overlap the outbound path are offset by 2.5 cm perpendicular to their local
// tangent — computed per-waypoint (central difference) so adjacent return
// points always shift in the same direction, eliminating offset-junction gaps.
function computeWaypointPts(): Array<{x: number, z: number}> {
  return WAYPOINTS.map(wp => ({x: wp.slabX * L.ROUTE_SCALE, z: -wp.slabZ * L.ROUTE_SCALE}));
}

// Build ribbon verts from pre-computed waypoint positions up to toIdx.
// Each segment shares its endpoint positions with adjacent segments (no gaps).
// Disc joints at every interior waypoint fill corner gaps (round joins).
function buildRibbonVerts(pts: Array<{x: number, z: number}>, toIdx: number):
    {verts: number[], idx: number[]} {
  const count = Math.min(toIdx + 1, pts.length);
  if (count < 2) return {verts: [], idx: []};
  const verts: number[] = [];
  const idx: number[] = [];

  // Connected quad strip
  for (let i = 0; i + 1 < count; i++) {
    const p0 = pts[i], p1 = pts[i + 1];
    const dx = p1.x - p0.x, dz = p1.z - p0.z;
    const len = Math.sqrt(dx * dx + dz * dz);
    if (len < 0.001) continue;
    const nx = -dz / len, nz = dx / len;
    const px = nx * L.RIB_W, pz = nz * L.RIB_W;
    const base = verts.length / 3;
    verts.push(
      p0.x + px, L.RIB_Y_LAND, p0.z + pz,
      p0.x - px, L.RIB_Y_LAND, p0.z - pz,
      p1.x + px, L.RIB_Y_LAND, p1.z + pz,
      p1.x - px, L.RIB_Y_LAND, p1.z - pz
    );
    idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
  }

  // Round joints — small disc in XZ plane at each interior waypoint
  const DS = 6;
  for (let i = 1; i + 1 < count; i++) {
    const {x: cx, z: cz} = pts[i];
    const center = verts.length / 3;
    verts.push(cx, L.RIB_Y_LAND, cz);
    for (let s = 0; s < DS; s++) {
      const a = (s / DS) * 2 * Math.PI;
      verts.push(cx + L.RIB_W * Math.cos(a), L.RIB_Y_LAND, cz + L.RIB_W * Math.sin(a));
    }
    for (let s = 0; s < DS; s++) {
      idx.push(center, center + 1 + s, center + 1 + (s + 1) % DS);
    }
  }

  return {verts, idx};
}

function meshFromVerts(verts: number[], idx: number[]): RenderMesh {
  const mb = new MeshBuilder([{name: 'position', components: 3}]);
  mb.topology = MeshTopology.Triangles;
  mb.indexType = MeshIndexType.UInt16;
  if (verts.length === 0) {
    mb.appendVerticesInterleaved([0,0,0, 0,0,0, 0,0,0]);
    mb.appendIndices([0,1,2]);
  } else {
    mb.appendVerticesInterleaved(verts);
    mb.appendIndices(idx);
  }
  mb.updateMesh();
  return mb.getMesh();
}

function buildRibbon(parent: SceneObject, waypointPts: Array<{x: number, z: number}>): RenderMeshVisual {
  // Remaining ribbon (full route) at 65% opacity
  const remData = buildRibbonVerts(waypointPts, WAYPOINTS.length - 1);
  const remObj = global.scene.createSceneObject('RibbonRem');
  remObj.setParent(parent);
  const remVis = remObj.createComponent('RenderMeshVisual') as RenderMeshVisual;
  remVis.mesh = meshFromVerts(remData.verts, remData.idx);
  const remMat = matAlpha(new vec4(C.RIB.x, C.RIB.y, C.RIB.z, 0.65));
  if (remMat) remVis.mainMaterial = remMat;
  remVis.setRenderOrder(10);

  // Done ribbon (initially empty) at full opacity — mesh replaced per-frame
  const doneObj = global.scene.createSceneObject('RibbonDone');
  doneObj.setParent(parent);
  const doneVis = doneObj.createComponent('RenderMeshVisual') as RenderMeshVisual;
  doneVis.mesh = meshFromVerts([], []);
  const doneMat = mat('rib', C.RIB.x, C.RIB.y, C.RIB.z);
  if (doneMat) doneVis.mainMaterial = doneMat;
  doneVis.setRenderOrder(11);

  return doneVis;
}

// ─── text helper ──────────────────────────────────────────────────────────
function makeText(
  parent: SceneObject, name: string,
  x: number, y: number, z: number,
  content: string, size: number, color: vec4,
  renderOrder: number
): Text {
  const obj = global.scene.createSceneObject(name);
  obj.setParent(parent);
  const tr = obj.getTransform();
  tr.setLocalPosition(new vec3(x, y, z));
  const t = obj.createComponent('Text') as Text;
  t.text = content;
  t.size = size;
  t.textFill.color = color;
  t.setRenderOrder(renderOrder);
  return t;
}

@component
export class BridgeRun extends BaseScriptComponent {
  private runLogic = new RunLogic();
  private frameCount = 0;
  private initialized = false;
  private camera: Camera | null = null;

  private layoutRoot: SceneObject | null = null;
  private mapPivot: SceneObject | null = null;

  private runnerObj: SceneObject | null = null;
  private coinObjs: SceneObject[] = [];
  private coinLogicIdx: number[] = [];
  private pinBalls: SceneObject[] = [];

  private hudScore: Text | null = null;
  private hudMult: Text | null = null;
  private hudStops: Text | null = null;
  private hudNextStop: Text | null = null;
  private hudCaution: Text | null = null;
  private hudState: Text | null = null;

  private stopPanelRoot: SceneObject | null = null;
  private stopTokenObj: SceneObject | null = null;
  private stopTag1: Text | null = null;
  private stopTag2: Text | null = null;
  private stopIconText: Text | null = null;
  private pillText: Text | null = null;
  private hudDist: Text | null = null;
  private ribbonDoneVis: RenderMeshVisual | null = null;
  private waypointPts: Array<{x: number, z: number}> = [];
  private lastCoveredIdx = -1;

  private btnPrimary: SceneObject | null = null;
  private btnPrimaryLabel: Text | null = null;
  private btnWait: SceneObject | null = null;
  private btnWaitLabel: Text | null = null;

  onAwake(): void {
    this.createEvent('UpdateEvent').bind(this.onUpdate.bind(this));
    if (SELF_TEST) this.runSelfTest();
  }

  private onUpdate(): void {
    this.frameCount++;
    if (!this.initialized && this.frameCount >= 3) {
      this.initialize();
    }
    if (!this.initialized) return;
    if (
      this.runLogic.state === RunState.RUN_FORWARD ||
      this.runLogic.state === RunState.STOP_PAUSED
    ) {
      this.runLogic.update(getDeltaTime());
    }
    this.updateView();
  }

  private initialize(): void {
    this.initialized = true;
    this.camera = this.findCamera();
    this.buildScene();
    this.printLayoutReport();
  }

  private findCamera(): Camera | null {
    for (let i = 0; i < global.scene.getRootObjectsCount(); i++) {
      const root = global.scene.getRootObject(i);
      const cam = root.getComponent('Camera') as Camera | null;
      if (cam) return cam;
      for (let j = 0; j < root.getChildrenCount(); j++) {
        const c = root.getChild(j).getComponent('Camera') as Camera | null;
        if (c) return c;
      }
    }
    return null;
  }

  // ── scene construction ───────────────────────────────────────────────────

  private buildScene(): void {
    // LayoutRoot: snapshotted to camera pose
    this.layoutRoot = global.scene.createSceneObject('LayoutRoot');
    if (this.camera && !HEAD_LOCK) {
      const ct = this.camera.getSceneObject().getTransform();
      const lt = this.layoutRoot.getTransform();
      lt.setWorldPosition(ct.getWorldPosition());
      lt.setWorldRotation(ct.getWorldRotation());
    }

    // Safe frame (debug)
    if (SHOW_SAFE_FRAME) this.buildSafeFrame(this.layoutRoot);

    // Map pivot (tilted slab)
    this.mapPivot = global.scene.createSceneObject('MapPivot');
    this.mapPivot.setParent(this.layoutRoot);
    const pt = this.mapPivot.getTransform();
    pt.setLocalPosition(new vec3(L.MAP_X, L.MAP_Y, L.MAP_Z));
    pt.setLocalRotation(quat.fromEulerVec(new vec3(L.MAP_TILT, 0, 0)));

    // Slab (hidden — only route is visible)
    addBox(this.mapPivot, 'Slab',
      0, -L.SLAB_T / 2, 0,
      L.SLAB_W / 2, L.SLAB_T / 2, L.SLAB_D / 2,
      C.SLAB_TOP, 0
    ).getTransform().setLocalScale(new vec3(0, 0, 0));

    // River band (hidden)
    addBox(this.mapPivot, 'River',
      0, 0.12, -2,
      L.SLAB_W / 2, 0.12, 2.5,
      C.RIVER, 1
    ).getTransform().setLocalScale(new vec3(0, 0, 0));

    // Route ribbon (remaining dim + done bright, done rebuilt in updateView)
    this.waypointPts = computeWaypointPts();
    this.ribbonDoneVis = buildRibbon(this.mapPivot, this.waypointPts);

    // Coins
    this.buildCoins(this.mapPivot);

    // Runner puck: white rim + coral top, flat on route
    const runnerGroup = global.scene.createSceneObject('Runner');
    runnerGroup.setParent(this.mapPivot);
    addDiscFlat(runnerGroup, 'RunnerRim', 0, 0, 0, 0.65, C.WHITE, 20);
    addDiscFlat(runnerGroup, 'RunnerTop', 0, 0.015, 0, 0.55, C.RUNNER, 21);
    this.runnerObj = runnerGroup;

    // Stop pins
    this.buildPins(this.mapPivot);

    // Finish flag at City Hall — last point of route.json
    const finWP = WAYPOINTS[WAYPOINTS.length - 1];
    const finX = finWP.slabX * L.ROUTE_SCALE, finZ = -finWP.slabZ * L.ROUTE_SCALE;
    const finFlag = global.scene.createSceneObject('FinishFlag');
    finFlag.setParent(this.mapPivot);
    finFlag.getTransform().setLocalPosition(new vec3(finX, 1.5, finZ));
    finFlag.getTransform().setLocalRotation(quat.fromEulerVec(new vec3(-L.MAP_TILT, 0, 0)));
    const cs = 0.3; // half-cell size
    addBox(finFlag, 'FC1', -cs,  cs, 0, cs, cs, 0.05, c4(0.05, 0.05, 0.05), 22);
    addBox(finFlag, 'FC2',  cs,  cs, 0, cs, cs, 0.05, C.WHITE, 22);
    addBox(finFlag, 'FC3', -cs, -cs, 0, cs, cs, 0.05, C.WHITE, 22);
    addBox(finFlag, 'FC4',  cs, -cs, 0, cs, cs, 0.05, c4(0.05, 0.05, 0.05), 22);
    addBox(finFlag, 'FPole', 0, -1.2, 0, 0.07, 1.0, 0.07, c4(0.8, 0.8, 0.8), 22);
    const finLbl = makeText(this.mapPivot, 'FinLbl', finX, 3.0, finZ,
      'Finish', TS.MAP_LBL, C.MAP_TEXT, 30);
    finLbl.getSceneObject().getTransform().setLocalRotation(
      quat.fromEulerVec(new vec3(-L.MAP_TILT + Math.PI, 0, 0)));

    // Mile tick marks (small white discs, camera-facing)
    for (let mi = 1; mi * 1609.34 < ROUTE_LENGTH_M; mi++) {
      const rp = this.runLogic.interpolateRoute(mi * 1609.34);
      const tk = addDisc(this.mapPivot, 'MiTick' + mi,
        rp.slabX * L.ROUTE_SCALE, L.RIB_Y_LAND + 0.05, -rp.slabZ * L.ROUTE_SCALE,
        0.22, C.WHITE, 15);
      tk.getTransform().setLocalRotation(quat.fromEulerVec(new vec3(-L.MAP_TILT, 0, 0)));
    }

    // Start label next to route start position
    const startX = WAYPOINTS[0].slabX * L.ROUTE_SCALE;
    const startZ = -WAYPOINTS[0].slabZ * L.ROUTE_SCALE;
    makeText(this.mapPivot, 'LblStart', startX + 1.5, L.PIN_H + 0.5, startZ,
      'Start', TS.MAP_LBL, C.MAP_TEXT, 30);

    // HUD
    this.buildHUD(this.layoutRoot);

    // Top-center nav pill
    this.buildPill(this.layoutRoot);

    // Controls strip
    this.buildControls(this.layoutRoot);

    // Stop panel (hidden initially)
    this.buildStopPanel(this.layoutRoot);

    // Initial view update
    this.updateView();
  }

  private buildSafeFrame(root: SceneObject): void {
    const hw = L.SAFE_W / 2, hh = L.SAFE_H / 2, t = 0.1;
    const z = -120;
    addBox(root, 'SFTop',    0,  hh + t, z, hw + t, t, t, C.SAFE, 50);
    addBox(root, 'SFBottom', 0, -hh - t, z, hw + t, t, t, C.SAFE, 50);
    addBox(root, 'SFLeft',  -hw - t, 0, z, t, hh + t, t, C.SAFE, 50);
    addBox(root, 'SFRight',  hw + t, 0, z, t, hh + t, t, C.SAFE, 50);
  }

  private buildCoins(parent: SceneObject): void {
    this.coinObjs = [];
    this.coinLogicIdx = [];

    // Compute stop pin positions in slab space for proximity filtering
    const stopEvs = EVENTS.filter(e => e.type === 'stop');
    const pinPos: Array<{x: number; z: number}> = stopEvs.map(ev => {
      const rp = this.runLogic.interpolateRoute(ev.distM);
      return {x: rp.slabX * L.ROUTE_SCALE, z: -rp.slabZ * L.ROUTE_SCALE};
    });

    // Pick up to 20 coins, each at least 2 cm from other selected coins and pins
    const selected: number[] = [];
    for (let i = 0; i < COINS.length && selected.length < 20; i++) {
      const cx = COINS[i].slabX * L.ROUTE_SCALE;
      const cz = -COINS[i].slabZ * L.ROUTE_SCALE;
      let tooClose = false;
      for (const j of selected) {
        const dx = cx - COINS[j].slabX * L.ROUTE_SCALE;
        const dz = cz - (-COINS[j].slabZ * L.ROUTE_SCALE);
        if (dx * dx + dz * dz < 4) { tooClose = true; break; }
      }
      if (!tooClose) {
        for (const pp of pinPos) {
          const dx = cx - pp.x, dz = cz - pp.z;
          if (dx * dx + dz * dz < 4) { tooClose = true; break; }
        }
      }
      if (tooClose) continue;
      selected.push(i);
      const obj = addDisc(parent, 'Coin' + i,
        cx, L.COIN_Y, cz,
        L.COIN_R, C.COIN, 20
      );
      // Counter-rotate to cancel slab tilt so the disc faces the camera
      obj.getTransform().setLocalRotation(
        quat.fromEulerVec(new vec3(-L.MAP_TILT, 0, 0))
      );
      this.coinObjs.push(obj);
      this.coinLogicIdx.push(i);
    }
  }

  private buildPins(parent: SceneObject): void {
    this.pinBalls = [];
    const stopEvents = EVENTS.filter(e => e.type === 'stop');
    const labels = ['BK Bridge', 'DUMBO', 'Doyers St'];
    for (let i = 0; i < stopEvents.length; i++) {
      const ev = stopEvents[i];
      const rp = this.runLogic.interpolateRoute(ev.distM);
      const x = rp.slabX * L.ROUTE_SCALE;
      const z = -rp.slabZ * L.ROUTE_SCALE;

      // Flat disc marker snapped onto the route ribbon
      const marker = addDiscFlat(parent, 'PinMarker' + i,
        x, L.RIB_Y_LAND + 0.05, z, 0.5, C.PIN[i], 20
      );
      this.pinBalls.push(marker);

      // Label above marker, camera-facing
      const lx = x > 0 ? x - 2 : x + 2;
      const lbl = makeText(parent, 'PinLbl' + i, lx, 3.0, z,
        labels[i], TS.MAP_LBL, C.MAP_TEXT, 30);
      lbl.getSceneObject().getTransform().setLocalRotation(
        quat.fromEulerVec(new vec3(-L.MAP_TILT + Math.PI, 0, 0))
      );
    }
  }

  private buildHUD(root: SceneObject): void {
    const lz = L.HUD_L_Z;
    // Single row above map top edge (map top ~14 cm at MAP_TILT 55°; 2 cm clear → Y 15)
    const hudRowY = 15;
    this.hudScore = makeText(root, 'HudScore', -26, hudRowY, lz, '◎ 0', TS.HUD, C.HUD_TEXT, 30);
    this.hudMult = makeText(root, 'HudMult', -17, hudRowY, lz, '1x', TS.HUD, C.HUD_TEXT, 30);
    this.hudStops = makeText(root, 'HudStops', -9, hudRowY, lz, '★ 0/3', TS.HUD, C.HUD_TEXT, 30);
    this.hudDist = makeText(root, 'HudDist', -1, hudRowY, lz, '0.0 / ' + TOTAL_MI + ' mi', TS.HUD, C.HUD_TEXT, 30);

    const rx = L.HUD_R_X, ry = L.HUD_R_Y, rz = L.HUD_R_Z;
    this.hudNextStop = makeText(root, 'HudNext', rx, ry, rz, 'Next: BK Bridge', TS.HUD, C.HUD_TEXT, 30);
    this.hudCaution = makeText(root, 'HudCaution', rx, ry - 2.2, rz, '', TS.HUD, C.HUD_TEXT, 30);
    this.hudState = makeText(root, 'HudState', rx, ry - 4.4, rz, '', TS.HUD_STATE, C.HUD_TEXT, 30);
  }

  private buildControls(root: SceneObject): void {
    const ctrlRoot = global.scene.createSceneObject('ControlsStrip');
    ctrlRoot.setParent(root);
    ctrlRoot.getTransform().setLocalPosition(new vec3(0, L.CTRL_Y, L.CTRL_Z));

    // Primary button — semi-transparent dark, contextual label
    const primObj = global.scene.createSceneObject('BtnPrimary');
    primObj.setParent(ctrlRoot);
    primObj.getTransform().setLocalPosition(new vec3(L.PRIMARY_X, 0, 0));
    const primVis = primObj.createComponent('RenderMeshVisual') as RenderMeshVisual;
    primVis.mesh = buildBox(L.BTN_W / 2, L.BTN_H / 2, L.BTN_T / 2);
    const primMat = matAlpha(new vec4(0.12, 0.14, 0.18, 0.80));
    if (primMat) primVis.mainMaterial = primMat;
    primVis.setRenderOrder(40);
    const primCol = primObj.createComponent('ColliderComponent') as ColliderComponent;
    const primShape = Shape.createBoxShape();
    primShape.size = new vec3(L.BTN_W, L.BTN_H, L.BTN_T);
    primCol.shape = primShape;
    const primIa = primObj.createComponent(Interactable.getTypeName()) as Interactable;
    primIa.onTriggerEnd.add(() => {
      const rl = this.runLogic;
      if (rl.state === RunState.READY) {
        rl.start();
      } else if (rl.state === RunState.RUN_COMPLETE) {
        rl.reset(); this.rebuildAfterReset();
      } else if (rl.state === RunState.STOP_PAUSED) {
        if (rl.activeStopIdx >= 0 && !rl.stops[rl.activeStopIdx].collected) {
          rl.collectToken();
        } else {
          rl.go();
        }
      }
    });
    this.btnPrimary = primObj;
    this.btnPrimaryLabel = makeText(primObj, 'BtnPrimLbl', 0, 0, L.BTN_T / 2 + 0.1,
      'Start run', TS.BTN, C.BTN_LABEL, 45);

    if (!SHOW_DEMO_CONTROLS) return;

    // Secondary pills: Next stop / Wait 60 s / Reset
    const secLabels = ['Next stop', 'Wait 60 s', 'Reset'];
    const secCallbacks = [
      () => { this.runLogic.nextStop(); },
      () => { this.runLogic.wait60s(); },
      () => { this.runLogic.reset(); this.rebuildAfterReset(); },
    ];
    for (let i = 0; i < 3; i++) {
      const btn = addBox(ctrlRoot, 'BtnSec' + i,
        L.SEC_XS[i], 0, 0,
        L.SEC_W / 2, L.SEC_H / 2, L.BTN_T / 2,
        C.BTN_DIM, 40
      );
      const col = btn.createComponent('ColliderComponent') as ColliderComponent;
      const shape = Shape.createBoxShape();
      shape.size = new vec3(L.SEC_W, L.SEC_H, L.BTN_T);
      col.shape = shape;
      const ia = btn.createComponent(Interactable.getTypeName()) as Interactable;
      const cb = secCallbacks[i];
      ia.onTriggerEnd.add(() => cb());
      const lbl = makeText(btn, 'SecLbl' + i, 0, 0, L.BTN_T / 2 + 0.1,
        secLabels[i], TS.HUD_STATE, C.BTN_LABEL, 45);
      if (i === 1) {
        this.btnWait = btn;
        this.btnWaitLabel = lbl;
      }
    }
  }

  private buildStopPanel(root: SceneObject): void {
    this.stopPanelRoot = global.scene.createSceneObject('StopPanel');
    this.stopPanelRoot.setParent(root);
    this.stopPanelRoot.getTransform().setLocalPosition(new vec3(L.STOP_X, L.STOP_Y, L.STOP_Z));
    this.stopPanelRoot.enabled = false;
    this.stopPanelRoot.getTransform().setLocalScale(new vec3(0, 0, 0));

    // Token disc — 60 % of original radius, shifted 1.5 cm down
    const DISC_Y = -1.5;
    this.stopTokenObj = addDisc(this.stopPanelRoot, 'Token', 0, DISC_Y, 0, 2.4, C.PIN[0], 20);
    const col = this.stopTokenObj.createComponent('ColliderComponent') as ColliderComponent;
    const shape = Shape.createBoxShape();
    shape.size = new vec3(5, 5, 1);
    col.shape = shape;
    const ia = this.stopTokenObj.createComponent(Interactable.getTypeName()) as Interactable;
    ia.onTriggerEnd.add(() => this.runLogic.collectToken());

    // Tag lines ≥1 cm below disc bottom (disc bottom at DISC_Y - 2.4 = -3.9)
    this.stopTag1 = makeText(this.stopPanelRoot, 'Tag1', 0, -5.2, 0, '', TS.TAG, C.HUD_TEXT, 30);
    this.stopTag2 = makeText(this.stopPanelRoot, 'Tag2', 0, -7.1, 0, '', TS.TAG, C.HUD_TEXT, 30);

    // Icon text 1 cm in front of the disc — large and dark so number is readable
    this.stopIconText = makeText(this.stopPanelRoot, 'TokenIcon', 0, DISC_Y, 1, '', 100, C.MAP_TEXT, 25);
  }

  // ── view update ───────────────────────────────────────────────────────────

  private updateView(): void {
    if (!this.initialized) return;
    const rl = this.runLogic;

    // Runner position
    if (this.runnerObj) {
      const rp = rl.interpolateRoute(rl.distM);
      const x = rp.slabX * L.ROUTE_SCALE;
      const z = -rp.slabZ * L.ROUTE_SCALE;
      this.runnerObj.getTransform().setLocalPosition(new vec3(x, L.RUNNER_Y, z));
    }

    // Coins (only the ~20 displayed coins; coinLogicIdx maps to rl.coins)
    for (let i = 0; i < this.coinObjs.length; i++) {
      const co = this.coinObjs[i];
      const li = this.coinLogicIdx[i];
      const cs = rl.coins[li];
      if (!cs.collected) {
        co.enabled = true;
        co.getTransform().setLocalScale(new vec3(1, 1, 1));
        const vis = co.getComponent('RenderMeshVisual') as RenderMeshVisual | null;
        if (vis) {
          vis.mainPassOverrides.baseColor = C.COIN;
        }
        if (cs.popping) {
          const s = 1 + (1 - cs.popTimer / 0.3) * 0.5;
          co.getTransform().setLocalScale(new vec3(s, s, s));
        }
      } else {
        co.enabled = false;
        co.getTransform().setLocalScale(new vec3(0, 0, 0));
      }
    }

    // HUD left
    if (this.hudScore) this.hudScore.text = '◎ ' + rl.score;
    if (this.hudMult) this.hudMult.text = rl.multiplier + 'x';
    if (this.hudStops) this.hudStops.text = '★ ' + rl.stopsCollected + '/3';

    // HUD right
    if (this.hudNextStop) {
      const rawLabel = rl.nextStopLabel;
      if (rl.state === RunState.RUN_COMPLETE) {
        this.hudNextStop.text = '';
        this.hudNextStop.textFill.color = C.HUD_TEXT;
      } else if (rawLabel === 'Done') {
        this.hudNextStop.text = '';
      } else {
        this.hudNextStop.text = rawLabel.replace('Brooklyn Bridge', 'BK Bridge');
        const nextIdx = rl.stops.findIndex(s => !s.collected);
        this.hudNextStop.textFill.color = nextIdx >= 0 ? C.PIN[nextIdx] : C.HUD_TEXT;
      }
    }
    if (this.hudCaution) {
      const cautionText = rl.hudCautionLabel === 'Tour stop' ? '' : rl.hudCautionLabel;
      this.hudCaution.text = rl.rested || cautionText;
    }
    if (this.hudState) {
      this.hudState.text = this.getFriendlyState();
    }
    if (this.pillText) {
      this.pillText.text = this.getPillText();
    }

    // Distance HUD
    if (this.hudDist) {
      this.hudDist.text = (rl.distM / 1609.34).toFixed(1) + ' / ' + TOTAL_MI + ' mi';
    }

    // Progress ribbon: rebuild covered segment every 15 frames
    if (this.frameCount % 15 === 0 && this.ribbonDoneVis) {
      const covIdx = Math.min(Math.floor(rl.distM / 12), WAYPOINTS.length - 2);
      if (covIdx !== this.lastCoveredIdx) {
        this.lastCoveredIdx = covIdx;
        const data = buildRibbonVerts(this.waypointPts, covIdx);
        this.ribbonDoneVis.mesh = meshFromVerts(data.verts, data.idx);
      }
    }

    // Primary button label
    if (this.btnPrimaryLabel) {
      this.btnPrimaryLabel.text = this.getPrimaryLabel();
      const vis = this.btnPrimary ? (this.btnPrimary.getComponent('RenderMeshVisual') as RenderMeshVisual | null) : null;
      const isRunning = rl.state === RunState.RUN_FORWARD;
      const isCollect = rl.state === RunState.STOP_PAUSED && rl.activeStopIdx >= 0 &&
        !rl.stops[rl.activeStopIdx].collected;
      if (vis) {
        if (isCollect) {
          const pulse = 0.5 + 0.5 * Math.sin(rl.simTime * Math.PI * 1.2);
          vis.mainPassOverrides.baseColor = new vec4(0.00, 0.45, 0.50, 0.85 + 0.15 * pulse);
        } else if (isRunning) {
          vis.mainPassOverrides.baseColor = new vec4(0.12, 0.14, 0.18, 0.55);
        } else {
          vis.mainPassOverrides.baseColor = new vec4(0.12, 0.14, 0.18, 0.90);
        }
      }
      if (this.btnPrimaryLabel) this.btnPrimaryLabel.textFill.color = isRunning ? C.BTN_TEXT_DIM : C.BTN_LABEL;
    }
    // Wait 60 s button: dimmed outside stops
    if (this.btnWait) {
      const vis = this.btnWait.getComponent('RenderMeshVisual') as RenderMeshVisual | null;
      const enabled = rl.state === RunState.STOP_PAUSED && rl.activeStopIdx >= 0 &&
        !rl.stops[rl.activeStopIdx].waitApplied;
      if (vis) vis.mainPassOverrides.baseColor = enabled ? C.BTN_FILL : C.BTN_DIM;
      if (this.btnWaitLabel) this.btnWaitLabel.textFill.color = enabled ? C.BTN_LABEL : C.BTN_TEXT_DIM;
    }

    // Stop panel
    this.updateStopPanel();
  }

  private getPrimaryLabel(): string {
    const rl = this.runLogic;
    if (rl.state === RunState.READY) return 'Start run';
    if (rl.state === RunState.RUN_FORWARD) return 'Running';
    if (rl.state === RunState.RUN_COMPLETE) return 'Run again';
    if (rl.state === RunState.STOP_PAUSED) {
      if (rl.activeCautionIdx >= 0) return 'Go';
      if (rl.activeStopIdx >= 0) {
        return rl.stops[rl.activeStopIdx].collected ? 'Go' : 'Collect';
      }
    }
    return 'Go';
  }

  private updateStopPanel(): void {
    const rl = this.runLogic;
    const show = rl.state === RunState.STOP_PAUSED && rl.activeStopIdx >= 0
      || rl.state === RunState.RUN_COMPLETE;
    if (this.stopPanelRoot) {
      this.stopPanelRoot.enabled = show;
      const s = show ? 1 : 0;
      this.stopPanelRoot.getTransform().setLocalScale(new vec3(s, s, s));
    }
    if (!show) return;

    if (rl.state === RunState.RUN_COMPLETE) {
      if (this.stopTag1) this.stopTag1.text = 'Run complete!';
      if (this.stopTag2) this.stopTag2.text = '◎ ' + rl.score + '  ★ 3/3  ' + rl.bestMultiplier + 'x';
      if (this.stopIconText) this.stopIconText.text = '★';
      if (this.stopTokenObj) {
        const vis = this.stopTokenObj.getComponent('RenderMeshVisual') as RenderMeshVisual | null;
        if (vis) vis.mainPassOverrides.baseColor = C.COIN;
        this.stopTokenObj.getTransform().setLocalScale(new vec3(1, 1, 1));
      }
      return;
    }

    const si = rl.activeStopIdx;
    const sInfo = STOPS[si];
    if (!sInfo) return;
    if (this.stopTokenObj) {
      const vis = this.stopTokenObj.getComponent('RenderMeshVisual') as RenderMeshVisual | null;
      if (vis) vis.mainPassOverrides.baseColor = C.PIN[si];
      // Pulse scale when uncollected
      if (!rl.stops[si].collected) {
        const pulse = 0.5 + 0.5 * Math.sin(rl.simTime * Math.PI * 1.2);
        const ds = 1.0 + 0.08 * pulse;
        this.stopTokenObj.getTransform().setLocalScale(new vec3(ds, ds, ds));
      } else {
        this.stopTokenObj.getTransform().setLocalScale(new vec3(1, 1, 1));
      }
    }

    const shortTagNames = ['BK Bridge', 'DUMBO', 'Doyers St'];
    if (this.stopTag1) this.stopTag1.text = shortTagNames[si] ?? '';
    if (this.stopTag2) this.stopTag2.text = sInfo.tagLine2 || '';
    if (this.stopIconText) this.stopIconText.text = String(si + 1);
  }

  private buildPill(root: SceneObject): void {
    const pillRoot = global.scene.createSceneObject('Pill');
    pillRoot.setParent(root);
    pillRoot.getTransform().setLocalPosition(new vec3(0, L.PILL_Y, L.MAP_Z));

    // Dark semi-transparent background
    const bg = global.scene.createSceneObject('PillBg');
    bg.setParent(pillRoot);
    const vis = bg.createComponent('RenderMeshVisual') as RenderMeshVisual;
    vis.mesh = buildBox(11, 1.6, 0.1);
    const m = matAlpha(new vec4(0.05, 0.05, 0.08, 0.55));
    if (m) vis.mainMaterial = m;
    vis.setRenderOrder(35);

    this.pillText = makeText(pillRoot, 'PillText', 0, 0, 0.3, '', TS.HUD, C.HUD_TEXT, 36);
  }

  private getPillText(): string {
    const rl = this.runLogic;
    const stops = rl.stops;
    if (!stops[0].collected) return 'Cross Brooklyn Bridge';
    if (!stops[1].collected) return 'Toward DUMBO';
    if (!stops[2].collected) return rl.distM >= 5540 ? 'Toward Doyers St' : 'Cross Manhattan Bridge';
    return 'Finish at City Hall';
  }

  private getFriendlyState(): string {
    const rl = this.runLogic;
    if (rl.state === RunState.RUN_COMPLETE) return '';
    if (rl.state === RunState.STOP_PAUSED && rl.activeStopIdx >= 0) return '';
    if (rl.state === RunState.STOP_PAUSED && rl.activeCautionIdx >= 0) return '';
    if (rl.state === RunState.RUN_FORWARD) {
      const near = this.getNearbyStop();
      if (near) return near;
    }
    return '';
  }

  private getNearbyStop(): string | null {
    const rl = this.runLogic;
    const stopNames = ['Near: BK Bridge', 'Near: DUMBO', 'Near: Doyers St'];
    const stopEvs = EVENTS.filter(e => e.type === 'stop');
    for (let i = 0; i < stopEvs.length; i++) {
      if (rl.stops[i] && rl.stops[i].collected) continue;
      const dist = Math.abs(stopEvs[i].distM - rl.distM);
      if (dist <= 200) return stopNames[i];
    }
    return null;
  }

  private rebuildAfterReset(): void {
    // Re-enable all coins and reset their scale
    for (let i = 0; i < this.coinObjs.length; i++) {
      this.coinObjs[i].enabled = true;
      this.coinObjs[i].getTransform().setLocalScale(new vec3(1, 1, 1));
    }
    // Reset pin ball colors
    for (let i = 0; i < this.pinBalls.length; i++) {
      const vis = this.pinBalls[i].getComponent('RenderMeshVisual') as RenderMeshVisual | null;
      if (vis) vis.mainPassOverrides.baseColor = C.PIN[i];
    }
    // Re-snapshot LayoutRoot to camera
    if (this.layoutRoot && this.camera && !HEAD_LOCK) {
      const ct = this.camera.getSceneObject().getTransform();
      const lt = this.layoutRoot.getTransform();
      lt.setWorldPosition(ct.getWorldPosition());
      lt.setWorldRotation(ct.getWorldRotation());
    }
  }

  // ── layout report (frame 5+) ──────────────────────────────────────────────

  private printLayoutReport(): void {
    if (!this.camera) {
      print('[BridgeRun] LAYOUT: no camera found');
      return;
    }
    const cam = this.camera;
    function screenBounds(obj: SceneObject): string {
      if (!obj) return 'null';
      const tr = obj.getTransform();
      const wp = tr.getWorldPosition();
      const sp = cam.worldSpaceToScreenSpace(wp);
      return 'screen(' + sp.x.toFixed(2) + ',' + sp.y.toFixed(2) + ')';
    }
    if (this.mapPivot) print('[BridgeRun] MapPivot ' + screenBounds(this.mapPivot));
    if (this.runnerObj) print('[BridgeRun] Runner ' + screenBounds(this.runnerObj));
    if (this.hudScore) print('[BridgeRun] HudLeft ' + screenBounds(this.hudScore.getSceneObject()));
    if (this.hudNextStop) print('[BridgeRun] HudRight ' + screenBounds(this.hudNextStop.getSceneObject()));
    if (this.stopPanelRoot) print('[BridgeRun] StopPanel ' + screenBounds(this.stopPanelRoot));
  }

  // ── self-test ─────────────────────────────────────────────────────────────

  private runSelfTest(): void {
    const results: string[] = [];

    function pass(name: string, cond: boolean, msg: string): void {
      if (cond) {
        print('SELFTEST PASS (' + name + '): ' + msg);
      } else {
        print('SELFTEST FAIL: (' + name + '): ' + msg);
      }
      results.push(cond ? 'PASS' : 'FAIL');
    }

    function advance(l: RunLogic, targetDist: number, autoHandle: boolean = true): void {
      let guard = 0;
      while (l.distM < targetDist && l.state !== RunState.RUN_COMPLETE && guard < 2000) {
        guard++;
        if (l.state === RunState.STOP_PAUSED && autoHandle) {
          if (l.activeCautionIdx >= 0) {
            l.update(CAUTION_AUTO_S + 0.1);
          } else if (l.activeStopIdx >= 0) {
            l.collectToken();
            l.go();
          } else {
            l.go();
          }
        } else {
          l.update(0.5);
        }
      }
      // If distM overshot targetDist and triggered a stop/caution on the last step,
      // flush it now so the caller gets a clean RUN_FORWARD state.
      if (autoHandle && l.state === RunState.STOP_PAUSED) {
        if (l.activeCautionIdx >= 0) {
          l.update(CAUTION_AUTO_S + 0.1);
        } else if (l.activeStopIdx >= 0) {
          l.collectToken();
          l.go();
        } else {
          l.go();
        }
      }
    }

    const CAUTION_AUTO_S = 3.1;

    // (a) start → RUN_FORWARD
    {
      const l = new RunLogic();
      l.start();
      pass('a', l.state === RunState.RUN_FORWARD, 'start → RUN_FORWARD');
    }

    // (b) first coin adds 10
    {
      const l = new RunLogic();
      l.start();
      const firstCoinDist = COINS[0].distM;
      advance(l, firstCoinDist + 1, false);
      pass('b', l.score === 10, 'first coin adds 10, got ' + l.score);
    }

    // (c) caution at 1836 pauses, multiplier holds, auto-resumes after 3s
    {
      const l = new RunLogic();
      l.start();
      // Advance to Stop 1 and collect it
      advance(l, EVENTS[1].distM + 1, true);
      // Now advance to caution zone
      advance(l, 1797, false); // enter zone
      const wasForward = l.state === RunState.STOP_PAUSED;
      const multBefore = l.multiplier;
      // Advance 3.1 s to trigger auto-resume
      l.update(CAUTION_AUTO_S);
      pass('c',
        wasForward && l.state === RunState.RUN_FORWARD && l.multiplier === multBefore,
        'caution pauses and auto-resumes, mult=' + l.multiplier);
    }

    // (d) Stop 1 collect → 2x ★ 1/3
    {
      const l = new RunLogic();
      l.start();
      advance(l, EVENTS[1].distM + 1, false); // reach Stop 1 without auto-handling
      // Should be at stop
      const atStop = l.state === RunState.STOP_PAUSED && l.activeStopIdx === 0;
      l.collectToken();
      pass('d',
        atStop && l.multiplier === 2 && l.stopsCollected === 1,
        'Stop1 collect → 2x ★1/3, mult=' + l.multiplier + ' stops=' + l.stopsCollected);
    }

    // (e) wait60s at a stop → one step down only
    {
      const l = new RunLogic();
      l.start();
      advance(l, EVENTS[1].distM + 1, false);
      l.collectToken(); // now 2x
      l.wait60s(); // should drop to 1x
      const after1 = l.multiplier;
      l.wait60s(); // second call should not change (once per stop)
      const after2 = l.multiplier;
      pass('e', after1 === 1 && after2 === 1, 'wait60s drops once: ' + after1 + '→' + after2);
    }

    // (f) stops 2 and 3 → 3x, held at cap
    {
      const l = new RunLogic();
      l.start();
      // Collect all 3 stops
      for (let si = 0; si < 3; si++) {
        advance(l, EVENTS[1 + si * 2].distM + 1, false);
        l.collectToken();
        l.go();
      }
      pass('f', l.multiplier === 3,
        'after 3 stops mult=' + l.multiplier + ' (cap 3)');
    }

    // (g) end of route → RUN_COMPLETE ★ 3/3
    {
      const l = new RunLogic();
      l.start();
      advance(l, EVENTS[5].distM + 1); // past stop 3
      l.go(); // resume from stop 3 if still there
      advance(l, 7430);
      pass('g',
        l.state === RunState.RUN_COMPLETE && l.stopsCollected === 3,
        'end → RUN_COMPLETE ★3/3, state=' + l.state + ' stops=' + l.stopsCollected);
    }

    // (h) corrupted route → fallback, still completes 3/3
    {
      const l = new RunLogic([]);
      const hasWarning = l.warningMsg === 'ROUTE: fallback used';
      l.start();
      let guard = 0;
      while (l.state !== RunState.RUN_COMPLETE && guard < 400) {
        guard++;
        if (l.state === RunState.STOP_PAUSED) {
          if (l.activeStopIdx >= 0) l.collectToken();
          l.go();
        }
        l.update(1.0);
      }
      pass('h',
        hasWarning && l.state === RunState.RUN_COMPLETE && l.stopsCollected === 3,
        'fallback: warning=' + hasWarning + ' complete=' + (l.state === RunState.RUN_COMPLETE) + ' stops=' + l.stopsCollected);
    }

    // (i) all ui strings ≤ 6 words
    {
      let allOk = true;
      let bad = '';
      for (const s of UI_STRINGS) {
        const words = s.trim().split(/\s+/).length;
        if (words > 6) {
          allOk = false;
          bad = s + '(' + words + ')';
          break;
        }
      }
      pass('i', allOk, 'all strings ≤6 words' + (bad ? ' FAIL: ' + bad : ''));
    }

    const passed = results.filter(r => r === 'PASS').length;
    print('[BridgeRun] SELF-TEST ' + passed + '/' + results.length + ' PASS');
  }
}
