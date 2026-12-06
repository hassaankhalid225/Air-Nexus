import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/*
 * A 10-marla house that builds itself as the visitor scrolls.
 * progress runs 0 → 4, one unit per contract milestone:
 *   0–1 Foundation · 1–2 Grey structure · 2–3 Plaster · 3–4 Finishing
 * Everything is made from primitives so the hero loads with no model download.
 */

export const STAGE_COUNT = 4;

const BRICK_H = 0.2;
const BRICK_L = 0.44;
const WALL_T = 0.24;
const PLINTH_TOP = 0.4;
const F1_H = 3.2;
const SLAB_T = 0.25;
const F2_BASE = PLINTH_TOP + F1_H + SLAB_T;
const F2_H = 3.0;
const ROOF_BASE = F2_BASE + F2_H;

const COLOURS = {
  ground: "#d8c19a",
  plotEarth: "#b89a72",
  road: "#57524b",
  concrete: "#a7a197",
  plaster: "#efe4d0",
  boundary: "#e2d3b9",
  brickA: "#a33f1b",
  brickB: "#c75d2e",
  bamboo: "#c9a66b",
  wood: "#6e4026",
  metal: "#2b2a28",
  glass: "#2a3540",
  leaf: "#6d7d43",
  leafDark: "#4f5f33",
  trunk: "#6b4a2e",
  lawn: "#8a9a52",
  paving: "#cdbfa8",
};

type Opening = { u0: number; u1: number; v0: number; v1: number; kind: "window" | "door" };
type Wall = {
  x: number;
  z: number;
  axis: "x" | "z";
  length: number;
  baseY: number;
  height: number;
  openings: Opening[];
  exposedBrick?: boolean;
};
type Rect = { u0: number; u1: number; v0: number; v1: number };

function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const span = (p: number, a: number, b: number) => clamp01((p - a) / (b - a));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const SMALL = 0.0001;

/** Splits a wall face into the solid rectangles left around its openings. */
function solidRects(length: number, height: number, openings: Opening[]): Rect[] {
  const cuts = new Set<number>([0, length]);
  openings.forEach((o) => {
    cuts.add(o.u0);
    cuts.add(o.u1);
  });
  const xs = [...cuts].sort((a, b) => a - b);
  const rects: Rect[] = [];
  for (let i = 0; i < xs.length - 1; i++) {
    const [a, b] = [xs[i], xs[i + 1]];
    const holes = openings.filter((o) => o.u0 <= a && o.u1 >= b).sort((m, n) => m.v0 - n.v0);
    let y = 0;
    holes.forEach((h) => {
      if (h.v0 > y) rects.push({ u0: a, u1: b, v0: y, v1: h.v0 });
      y = Math.max(y, h.v1);
    });
    if (y < height) rects.push({ u0: a, u1: b, v0: y, v1: height });
  }
  return rects;
}

/** World-space centre of a point (u along the wall, v up the wall). */
function wallPoint(wall: Wall, u: number, v: number, out: THREE.Vector3) {
  const y = wall.baseY + v;
  return wall.axis === "x" ? out.set(wall.x + u, y, wall.z) : out.set(wall.x, y, wall.z + u);
}

function houseWalls(): Wall[] {
  const frontBack = 8.3;
  const side = 9.7;
  return [
    // Ground floor — the street-facing wall stays exposed brick after plaster.
    {
      x: -4.15, z: 5, axis: "x", length: frontBack, baseY: PLINTH_TOP, height: F1_H, exposedBrick: true,
      openings: [
        { u0: 1.0, u1: 3.8, v0: 0.8, v1: 2.4, kind: "window" },
        { u0: 5.3, u1: 6.4, v0: 0, v1: 2.2, kind: "door" },
      ],
    },
    {
      x: -4.15, z: -5, axis: "x", length: frontBack, baseY: PLINTH_TOP, height: F1_H,
      openings: [{ u0: 3.0, u1: 5.0, v0: 1.0, v1: 2.4, kind: "window" }],
    },
    ...[-4, 4].map<Wall>((x) => ({
      x, z: -4.85, axis: "z", length: side, baseY: PLINTH_TOP, height: F1_H,
      openings: [
        { u0: 3.0, u1: 4.6, v0: 1.0, v1: 2.4, kind: "window" },
        { u0: 6.6, u1: 7.6, v0: 1.6, v1: 2.4, kind: "window" },
      ],
    })),
    // First floor.
    {
      x: -4.15, z: 5, axis: "x", length: frontBack, baseY: F2_BASE, height: F2_H,
      openings: [
        { u0: 1.2, u1: 3.0, v0: 0, v1: 2.2, kind: "door" },
        { u0: 4.4, u1: 7.2, v0: 0.8, v1: 2.2, kind: "window" },
      ],
    },
    {
      x: -4.15, z: -5, axis: "x", length: frontBack, baseY: F2_BASE, height: F2_H,
      openings: [{ u0: 2.0, u1: 3.6, v0: 1.0, v1: 2.2, kind: "window" }],
    },
    ...[-4, 4].map<Wall>((x) => ({
      x, z: -4.85, axis: "z", length: side, baseY: F2_BASE, height: F2_H,
      openings: [{ u0: 5.0, u1: 6.6, v0: 1.0, v1: 2.2, kind: "window" }],
    })),
  ];
}

/** A mesh whose geometry sits on y = 0, so scale.y grows it from the ground up. */
function riser(w: number, h: number, d: number, material: THREE.Material) {
  const geometry = new THREE.BoxGeometry(w, h, d);
  geometry.translate(0, h / 2, 0);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function setGrow(object: THREE.Object3D, t: number) {
  object.visible = t > 0.001;
  object.scale.y = Math.max(SMALL, t);
}

function setPop(object: THREE.Object3D, t: number) {
  object.visible = t > 0.001;
  object.scale.setScalar(Math.max(SMALL, t));
}

type Animated = { object: THREE.Object3D; update: (p: number) => void };

export class HouseScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 0.5, 200);
  private sun = new THREE.DirectionalLight("#ffd9ae", 2.6);
  private hemi = new THREE.HemisphereLight("#fff1dc", "#b49a78", 1.1);
  private porchLights: THREE.PointLight[] = [];
  private glowMaterial = new THREE.MeshStandardMaterial({ color: "#3a3226", emissive: "#ffb766", emissiveIntensity: 0 });
  private windowMaterial: THREE.MeshPhysicalMaterial;
  private fog = new THREE.Fog("#e9cfa8", 38, 95);
  private blueprintMaterial = new THREE.LineBasicMaterial({ color: "#1f3d7a", transparent: true, opacity: 0.8 });
  private animated: Animated[] = [];
  private disposables: { dispose: () => void }[] = [];

  private targetProgress = 0;
  private progress = 0;
  private dark = false;
  private nightness = 0;
  private yaw = 0;
  private targetYaw = 0;
  private dragX: number | null = null;
  private frame = 0;
  private running = false;
  private clock = new THREE.Clock();
  private width = 1;
  private height = 1;

  constructor(private canvas: HTMLCanvasElement, private options: { reducedMotion: boolean; framing?: "hero" | "panel" }) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    const envMap = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    pmrem.dispose();
    this.scene.environment = envMap;
    this.scene.environmentIntensity = 0.35;
    this.scene.fog = this.fog;
    this.disposables.push(envMap);

    this.windowMaterial = new THREE.MeshPhysicalMaterial({
      color: COLOURS.glass, metalness: 0.4, roughness: 0.08, clearcoat: 1, emissive: "#ffb766", emissiveIntensity: 0,
    });

    this.setupLights();
    this.buildWorld();
    this.buildHouse();
    this.bindPointer();
    this.resize();
    this.apply(0);
  }

  // ---------- public API ----------

  setProgress(p: number) {
    this.targetProgress = Math.min(STAGE_COUNT, Math.max(0, p));
    if (this.options.reducedMotion) this.progress = this.targetProgress;
    if (!this.running) this.renderOnce();
  }

  setDark(dark: boolean) {
    this.dark = dark;
    this.fog.color.set(dark ? "#232536" : "#e9cfa8");
    this.blueprintMaterial.color.set(dark ? "#8fb0f0" : "#1f3d7a");
    if (!this.running) this.renderOnce();
  }

  setActive(active: boolean) {
    if (active === this.running) return;
    this.running = active;
    if (active) {
      this.clock.getDelta();
      this.frame = requestAnimationFrame(this.tick);
    } else {
      cancelAnimationFrame(this.frame);
    }
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.renderer.setSize(this.width, this.height, false);
    this.camera.aspect = this.width / this.height;
    // Hero on desktop: push the house right so the headline has room; on phones drop it below the copy.
    // Panel (e.g. the sign-in side panel): centred, nudged up to leave room for the caption.
    const panel = this.options.framing === "panel";
    const wide = this.width >= 900;
    const offsetX = panel || !wide ? 0 : -this.width * 0.2;
    const offsetY = panel ? this.height * 0.06 : wide ? 0 : -this.height * 0.2;
    this.camera.setViewOffset(this.width, this.height, offsetX, offsetY, this.width, this.height);
    this.camera.updateProjectionMatrix();
    if (!this.running) this.renderOnce();
  }

  dispose() {
    this.setActive(false);
    this.canvas.removeEventListener("pointerdown", this.onPointerDown);
    window.removeEventListener("pointermove", this.onPointerMove);
    window.removeEventListener("pointerup", this.onPointerUp);
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.InstancedMesh) {
        object.geometry.dispose();
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((m) => m.dispose());
      }
    });
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();
  }

  // ---------- loop ----------

  private tick = () => {
    // Allow large steps so slow or throttled frames still catch up to the scroll position.
    const dt = Math.min(this.clock.getDelta(), 0.5);
    const k = 1 - Math.exp(-dt * 4);
    this.progress += (this.targetProgress - this.progress) * k;
    this.yaw += (this.targetYaw - this.yaw) * (1 - Math.exp(-dt * 5));
    this.nightness += ((this.dark ? 1 : 0) - this.nightness) * (1 - Math.exp(-dt * 3));
    this.apply(this.clock.elapsedTime);
    this.renderer.render(this.scene, this.camera);
    if (this.running) this.frame = requestAnimationFrame(this.tick);
  };

  private renderOnce() {
    this.nightness = this.dark ? 1 : 0;
    this.apply(this.clock.elapsedTime);
    this.renderer.render(this.scene, this.camera);
  }

  private apply(time: number) {
    const p = this.progress;
    this.animated.forEach((a) => a.update(p));

    // Camera: starts as an aerial survey of the empty plot, settles to street level.
    const t = p / STAGE_COUNT;
    const drift = this.options.reducedMotion ? 0 : Math.sin(time * 0.12) * 0.06;
    const azimuth = 0.62 + t * 0.32 + this.yaw + drift;
    const polar = THREE.MathUtils.lerp(0.98, 1.2, easeOut(t));
    const radius = THREE.MathUtils.lerp(46, 39, easeOut(t)) * this.narrowZoom();
    const target = new THREE.Vector3(0, THREE.MathUtils.lerp(2.6, 3.1, t), 0.8);
    this.camera.position.set(
      target.x + radius * Math.sin(polar) * Math.sin(azimuth),
      target.y + radius * Math.cos(polar),
      target.z + radius * Math.sin(polar) * Math.cos(azimuth),
    );
    this.camera.lookAt(target);

    // Golden hour by day; warm windows and porch lamps at night.
    const n = this.nightness;
    this.sun.intensity = THREE.MathUtils.lerp(2.6, 0.35, n);
    this.sun.color.set(n > 0.5 ? "#9fb0e0" : "#ffd9ae");
    this.hemi.intensity = THREE.MathUtils.lerp(1.1, 0.28, n);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.35, 0.08, n);
    const lit = span(p, 3.4, 3.9) * n;
    this.windowMaterial.emissiveIntensity = lit * 0.9;
    this.glowMaterial.emissiveIntensity = 0.3 + lit * 3;
    this.porchLights.forEach((light) => (light.intensity = lit * 14));
  }

  /** Narrow portrait screens need the camera further back to fit the house's width. */
  private narrowZoom() {
    if (this.options.framing === "panel") return Math.min(2.2, Math.max(1.05, 1.3 / this.camera.aspect));
    if (this.width >= 900) return 1;
    return Math.min(2.2, Math.max(1.3, 0.95 / this.camera.aspect));
  }

  // ---------- pointer: drag to turn ----------

  private bindPointer() {
    this.canvas.addEventListener("pointerdown", this.onPointerDown);
    window.addEventListener("pointermove", this.onPointerMove);
    window.addEventListener("pointerup", this.onPointerUp);
  }

  private onPointerDown = (event: PointerEvent) => {
    this.dragX = event.clientX;
  };

  private onPointerMove = (event: PointerEvent) => {
    if (this.dragX === null) return;
    const dx = event.clientX - this.dragX;
    this.dragX = event.clientX;
    this.targetYaw = Math.max(-1.1, Math.min(1.1, this.targetYaw - dx * 0.006));
  };

  private onPointerUp = () => {
    this.dragX = null;
  };

  // ---------- building ----------

  private track(object: THREE.Object3D, update: (p: number) => void, parent: THREE.Object3D = this.scene) {
    parent.add(object);
    this.animated.push({ object, update });
    return object;
  }

  private material(color: string, roughness = 0.9, metalness = 0) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness });
  }

  private setupLights() {
    this.scene.add(this.hemi);
    this.sun.position.set(-14, 20, 12);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const cam = this.sun.shadow.camera;
    cam.left = -16;
    cam.right = 16;
    cam.top = 16;
    cam.bottom = -16;
    cam.near = 1;
    cam.far = 60;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.03;
    this.scene.add(this.sun);

    [-0.9, 2.4].forEach((x) => {
      const light = new THREE.PointLight("#ffb766", 0, 9, 1.6);
      light.position.set(x, 2.6, 6.2);
      this.porchLights.push(light);
      this.scene.add(light);
    });
  }

  private buildWorld() {
    const ground = new THREE.Mesh(new THREE.CircleGeometry(90, 48), this.material(COLOURS.ground, 1));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const road = new THREE.Mesh(new THREE.PlaneGeometry(140, 6), this.material(COLOURS.road, 0.95));
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.01, 12.5);
    road.receiveShadow = true;
    this.scene.add(road);

    const plot = new THREE.Mesh(new THREE.PlaneGeometry(12, 16.4), this.material(COLOURS.plotEarth, 1));
    plot.rotation.x = -Math.PI / 2;
    plot.position.set(0, 0.015, 0.8);
    plot.receiveShadow = true;
    this.scene.add(plot);

    // Neighbouring houses give the plot a street; fog keeps them quiet.
    const rand = mulberry32(7);
    const tints = ["#e8dcc6", "#dfcfb3", "#eadfcd", "#d9c6a6"];
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const h = 4 + rand() * 4;
        const block = riser(9, h * 0.8, 11, this.material(tints[i % tints.length]));
        block.position.set(side * (15 + i * 11), 0, 0.5);
        this.scene.add(block);
      }
    }
    for (let i = -3; i <= 3; i++) {
      const h = 4 + rand() * 4;
      const block = riser(10, h * 0.8, 9, this.material(tints[(i + 3) % tints.length]));
      block.position.set(i * 12, 0, -19);
      this.scene.add(block);
    }
    [15, 24, -26].forEach((x, i) => this.scene.add(this.tree(x, 9.4, 1 + (i % 2) * 0.2)));
  }

  private tree(x: number, z: number, size: number) {
    const group = new THREE.Group();
    const trunk = riser(0.22, 2.2, 0.22, this.material(COLOURS.trunk));
    group.add(trunk);
    const canopy = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.4, 0),
      new THREE.MeshStandardMaterial({ color: COLOURS.leaf, roughness: 0.9, flatShading: true }),
    );
    canopy.position.y = 2.9;
    canopy.scale.set(1, 1.15, 1);
    canopy.castShadow = true;
    const top = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.9, 0),
      new THREE.MeshStandardMaterial({ color: COLOURS.leafDark, roughness: 0.9, flatShading: true }),
    );
    top.position.set(0.5, 3.7, -0.3);
    top.castShadow = true;
    group.add(canopy, top);
    group.position.set(x, 0, z);
    group.scale.setScalar(size);
    return group;
  }

  private buildHouse() {
    const concrete = this.material(COLOURS.concrete, 0.95);
    const plaster = this.material(COLOURS.plaster, 0.85);

    // --- Foundation: trenches marked out, then the plinth rises over them.
    const trenchMaterial = this.material("#8c6f4d", 1);
    const trench = new THREE.Group();
    [
      [0, 5, 8.8, 0.7], [0, -5, 8.8, 0.7], [-4, 0, 0.7, 10.7], [4, 0, 0.7, 10.7],
    ].forEach(([x, z, w, d]) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.04, d), trenchMaterial);
      strip.position.set(x, 0.02, z);
      strip.receiveShadow = true;
      trench.add(strip);
    });
    this.track(trench, (p) => (trench.visible = p < 0.8));

    const plinth = riser(8.8, PLINTH_TOP, 10.8, concrete);
    this.track(plinth, (p) => setGrow(plinth, easeOut(span(p, 0.15, 0.8))));

    // Rebar stubs waiting for the columns.
    const columnSpots: [number, number][] = [
      [-4, -5], [0, -5], [4, -5], [-4, 0], [4, 0], [-4, 5], [0, 5], [4, 5],
    ];
    const rebarMaterial = this.material("#5b3a26", 0.6, 0.4);
    const rebar = new THREE.Group();
    columnSpots.forEach(([x, z]) => {
      const bar = riser(0.12, 1.4, 0.12, rebarMaterial);
      bar.position.set(x, PLINTH_TOP, z);
      rebar.add(bar);
    });
    this.track(rebar, (p) => setGrow(rebar, easeOut(span(p, 0.6, 0.95)) * (p < 1.4 ? 1 : 0)));

    // --- Grey structure: columns, brick walls course by course, two slabs.
    const columnsF1 = new THREE.Group();
    const columnsF2 = new THREE.Group();
    columnSpots.forEach(([x, z]) => {
      const c1 = riser(0.36, F1_H, 0.36, concrete);
      c1.position.set(x, PLINTH_TOP, z);
      columnsF1.add(c1);
      const c2 = riser(0.36, F2_H, 0.36, concrete);
      c2.position.set(x, F2_BASE, z);
      columnsF2.add(c2);
    });
    this.track(columnsF1, (p) => columnsF1.children.forEach((c) => setGrow(c, easeOut(span(p, 0.9, 1.25)))));
    this.track(columnsF2, (p) => columnsF2.children.forEach((c) => setGrow(c, easeOut(span(p, 1.75, 1.9)))));

    const walls = houseWalls();
    this.buildBlueprint(walls);
    this.buildBricks(walls);

    const slab1 = riser(8.8, SLAB_T, 12.2, concrete);
    slab1.position.z = 0.75;
    this.track(slab1, (p) => {
      const s = easeOut(span(p, 1.55, 1.75));
      slab1.visible = s > 0.001;
      slab1.position.y = PLINTH_TOP + F1_H + (1 - s) * 2.5;
    });

    const roof = riser(9.2, SLAB_T, 11.2, concrete);
    this.track(roof, (p) => {
      const s = easeOut(span(p, 2.2, 2.4));
      roof.visible = s > 0.001;
      roof.position.y = ROOF_BASE + (1 - s) * 2.5;
    });

    this.buildScaffolding();
    this.buildSiteProps();

    // --- Plaster: every wall except the exposed-brick street face.
    walls.filter((w) => !w.exposedBrick).forEach((wall, index) => {
      const shell = new THREE.Group();
      solidRects(wall.length, wall.height, wall.openings).forEach((r) => {
        const w = r.u1 - r.u0;
        const h = r.v1 - r.v0;
        const mesh = riser(w, h, WALL_T + 0.08, plaster);
        const centre = wallPoint(wall, r.u0 + w / 2, r.v0, new THREE.Vector3());
        mesh.position.copy(centre);
        if (wall.axis === "z") mesh.rotation.y = Math.PI / 2;
        shell.add(mesh);
      });
      // Plaster climbs each wall in turn, ground floor first.
      const start = 2.4 + index * 0.08;
      this.track(shell, (p) => shell.children.forEach((m) => setGrow(m, easeOut(span(p, start, start + 0.3)))));
    });

    // Slab edges and columns get rendered too.
    const slabEdge = riser(8.9, SLAB_T + 0.02, 12.3, plaster);
    slabEdge.position.set(0, PLINTH_TOP + F1_H - 0.01, 0.75);
    this.track(slabEdge, (p) => setPop(slabEdge, span(p, 2.9, 3.0) > 0 ? 1 : 0));
    const roofEdge = riser(9.3, SLAB_T + 0.02, 11.3, plaster);
    roofEdge.position.set(0, ROOF_BASE - 0.01, 0);
    this.track(roofEdge, (p) => setPop(roofEdge, span(p, 2.95, 3.0) > 0 ? 1 : 0));

    this.buildFinishing(walls);
  }

  /** The signed baseline drawn as blueprint lines; real materials fill it in. */
  private buildBlueprint(walls: Wall[]) {
    const plan = new THREE.Group();
    const outline = (w: number, h: number, d: number, x: number, y: number, z: number) => {
      const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d));
      const lines = new THREE.LineSegments(edges, this.blueprintMaterial);
      lines.position.set(x, y + h / 2, z);
      plan.add(lines);
    };
    outline(8.8, PLINTH_TOP, 10.8, 0, 0, 0);
    outline(8.3, F1_H, 10, 0, PLINTH_TOP, 0);
    outline(8.8, SLAB_T, 12.2, 0, PLINTH_TOP + F1_H, 0.75);
    outline(8.3, F2_H, 10, 0, F2_BASE, 0);
    outline(9.2, SLAB_T, 11.2, 0, ROOF_BASE, 0);
    outline(12, 1.7, 16.4, 0, 0, 0.8);

    // Door and window openings traced on the walls.
    const points: THREE.Vector3[] = [];
    const corner = (wall: Wall, u: number, v: number) => wallPoint(wall, u, v, new THREE.Vector3());
    walls.forEach((wall) => {
      const out = wall.axis === "x" ? new THREE.Vector3(0, 0, Math.sign(wall.z) * 0.02) : new THREE.Vector3(Math.sign(wall.x) * 0.02, 0, 0);
      wall.openings.forEach((o) => {
        const a = corner(wall, o.u0, o.v0).add(out);
        const b = corner(wall, o.u1, o.v0).add(out);
        const c = corner(wall, o.u1, o.v1).add(out);
        const d = corner(wall, o.u0, o.v1).add(out);
        points.push(a, b, b, c, c, d, d, a);
      });
    });
    plan.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), this.blueprintMaterial));

    this.track(plan, (p) => {
      const fade = 1 - span(p, 2.6, 3.4);
      this.blueprintMaterial.opacity = 0.75 * fade;
      plan.visible = fade > 0.01;
    });
  }

  private buildBricks(walls: Wall[]) {
    type Brick = { x: number; y: number; z: number; w: number; alongZ: boolean; floor: number };
    const bricks: Brick[] = [];
    const point = new THREE.Vector3();
    walls.forEach((wall) => {
      const floor = wall.baseY > PLINTH_TOP ? 1 : 0;
      solidRects(wall.length, wall.height, wall.openings).forEach((r) => {
        const firstRow = Math.round(r.v0 / BRICK_H);
        const lastRow = Math.round(r.v1 / BRICK_H);
        for (let row = firstRow; row < lastRow; row++) {
          const shift = row % 2 === 0 ? 0 : BRICK_L / 2;
          for (let s = -shift; s < wall.length; s += BRICK_L) {
            const a = Math.max(s, r.u0);
            const b = Math.min(s + BRICK_L, r.u1);
            if (b - a < 0.06) continue;
            wallPoint(wall, (a + b) / 2, row * BRICK_H + BRICK_H / 2, point);
            bricks.push({ x: point.x, y: point.y, z: point.z, w: b - a, alongZ: wall.axis === "z", floor });
          }
        }
      });
    });
    bricks.sort((m, n) => m.floor - n.floor || m.y - n.y);
    const floor1Count = bricks.filter((b) => b.floor === 0).length;

    const geometry = new THREE.BoxGeometry(1, BRICK_H - 0.025, WALL_T);
    const material = new THREE.MeshStandardMaterial({ roughness: 0.92 });
    const mesh = new THREE.InstancedMesh(geometry, material, bricks.length);
    // The visible count changes every frame, so a cached bounding sphere would cull the wall.
    mesh.frustumCulled = false;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const rand = mulberry32(42);
    const colourA = new THREE.Color(COLOURS.brickA);
    const colourB = new THREE.Color(COLOURS.brickB);
    const colour = new THREE.Color();
    const matrix = new THREE.Matrix4();
    const rotation = new THREE.Quaternion();
    const turned = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI / 2);
    const identity = new THREE.Quaternion();
    bricks.forEach((brick, i) => {
      rotation.copy(brick.alongZ ? turned : identity);
      matrix.compose(new THREE.Vector3(brick.x, brick.y, brick.z), rotation, new THREE.Vector3(brick.w - 0.025, 1, 1));
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, colour.copy(colourA).lerp(colourB, rand()));
    });
    const total = bricks.length;
    this.track(mesh, (p) => {
      const f1 = span(p, 1.0, 1.55);
      const f2 = span(p, 1.8, 2.2);
      mesh.count = f2 > 0 ? floor1Count + Math.floor((total - floor1Count) * f2) : Math.floor(floor1Count * f1);
      mesh.visible = mesh.count > 0;
    });
  }

  private buildScaffolding() {
    // Bamboo scaffolding, as on most sites here: poles plus horizontal ties.
    const poles: THREE.Matrix4[] = [];
    const up = new THREE.Quaternion();
    const flatX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
    const flatZ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
    const H = 7.6;
    const add = (x: number, y: number, z: number, q: THREE.Quaternion, len: number) =>
      poles.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, len, 1)));
    const frontZ = 5.9;
    const sideX = 4.9;
    for (let x = -4.4; x <= 4.4; x += 2.2) add(x, H / 2, frontZ, up, H);
    for (let z = -4.4; z <= 4.4; z += 2.2) add(sideX, H / 2, z, up, H);
    for (let y = 1.6; y < H; y += 1.8) {
      add(0, y, frontZ, flatX, 9.2);
      add(sideX, y, 0, flatZ, 9.2);
    }
    const geometry = new THREE.CylinderGeometry(0.05, 0.05, 1, 6);
    const mesh = new THREE.InstancedMesh(geometry, this.material(COLOURS.bamboo, 0.8), poles.length);
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    poles.forEach((m, i) => mesh.setMatrixAt(i, m));
    const group = new THREE.Group();
    group.add(mesh);
    this.track(group, (p) => setGrow(group, easeOut(span(p, 0.95, 1.3)) * (1 - span(p, 2.85, 3.15))));
  }

  private buildSiteProps() {
    const props = new THREE.Group();
    const brickStack = riser(1.6, 0.8, 0.9, this.material(COLOURS.brickB));
    brickStack.position.set(-4.6, 0, 7.6);
    const brickStack2 = riser(1.0, 0.5, 0.9, this.material(COLOURS.brickA));
    brickStack2.position.set(-3.2, 0, 7.8);
    const sand = new THREE.Mesh(new THREE.ConeGeometry(1.3, 1.0, 10), this.material("#d6b57d", 1));
    sand.position.set(4.3, 0.5, 7.4);
    sand.castShadow = true;
    const bagMaterial = this.material("#cfc8ba", 0.9);
    for (let i = 0; i < 5; i++) {
      const bag = riser(0.7, 0.22, 0.45, bagMaterial);
      bag.position.set(2.4 + (i % 2) * 0.1, i * 0.22, 7.6);
      bag.rotation.y = i * 0.25;
      props.add(bag);
    }
    props.add(brickStack, brickStack2, sand);
    this.track(props, (p) => setPop(props, 1 - easeOut(span(p, 3.05, 3.3))));
  }

  private buildFinishing(walls: Wall[]) {
    const fin = (from: number, to: number) => (p: number) => easeOut(span(p, from, to));

    // Glass, doors and sills in every opening.
    const wood = this.material(COLOURS.wood, 0.6);
    const sillMaterial = this.material("#d9cdb8", 0.7);
    const fittings = new THREE.Group();
    walls.forEach((wall) => {
      wall.openings.forEach((o) => {
        const w = o.u1 - o.u0;
        const h = o.v1 - o.v0;
        const centre = wallPoint(wall, o.u0 + w / 2, o.v0, new THREE.Vector3());
        const isDoor = o.kind === "door" && wall.baseY === PLINTH_TOP;
        const pane = riser(w, h, 0.08, isDoor ? wood : this.windowMaterial);
        pane.position.copy(centre);
        if (wall.axis === "z") pane.rotation.y = Math.PI / 2;
        fittings.add(pane);
        if (o.kind === "window") {
          const sill = riser(w + 0.2, 0.08, WALL_T + 0.22, sillMaterial);
          sill.position.copy(centre).setY(centre.y - 0.08);
          if (wall.axis === "z") sill.rotation.y = Math.PI / 2;
          fittings.add(sill);
        }
      });
    });
    this.track(fittings, (p) => fittings.children.forEach((c) => setGrow(c, fin(3.1, 3.45)(p))));

    // Roof: parapet and the black water tank every house here has.
    const plaster = this.material(COLOURS.plaster, 0.85);
    const roofTop = ROOF_BASE + SLAB_T;
    const parapet = new THREE.Group();
    [
      [0, 5.5, 9.2, 0.2], [0, -5.5, 9.2, 0.2], [-4.5, 0, 0.2, 11.2], [4.5, 0, 0.2, 11.2],
    ].forEach(([x, z, w, d]) => {
      const piece = riser(w, 0.9, d, plaster);
      piece.position.set(x, roofTop, z);
      parapet.add(piece);
    });
    this.track(parapet, (p) => setGrow(parapet, fin(3.2, 3.5)(p)));

    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 1.2, 20), this.material("#1f1e1c", 0.5));
    tank.position.set(2.4, roofTop + 0.6, -3.2);
    tank.castShadow = true;
    this.track(tank, (p) => setPop(tank, fin(3.5, 3.7)(p)));

    // Balcony glass and rail on the cantilevered slab.
    const balcony = new THREE.Group();
    const glass = new THREE.Mesh(
      new THREE.BoxGeometry(8.6, 1.0, 0.05),
      new THREE.MeshPhysicalMaterial({ color: "#9fb4c0", roughness: 0.05, transparent: true, opacity: 0.35 }),
    );
    glass.position.set(0, F2_BASE + 0.5, 6.78);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(8.7, 0.06, 0.1), this.material(COLOURS.metal, 0.4, 0.6));
    rail.position.set(0, F2_BASE + 1.03, 6.78);
    rail.castShadow = true;
    balcony.add(glass, rail);
    this.track(balcony, (p) => setPop(balcony, fin(3.3, 3.55)(p)));

    // Porch lamps either side of the door.
    const lamps = new THREE.Group();
    [0.9, 2.6].forEach((x) => {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.14), this.glowMaterial);
      lamp.position.set(x, PLINTH_TOP + 2.4, 5.2);
      lamps.add(lamp);
    });
    this.track(lamps, (p) => setPop(lamps, fin(3.5, 3.6)(p)));

    // Boundary wall with a gate, lawn and paved drive.
    const boundary = new THREE.Group();
    const boundaryMaterial = this.material(COLOURS.boundary, 0.9);
    const copingMaterial = this.material(COLOURS.brickA, 0.8);
    const segments: [number, number, number, number][] = [
      [-6, 9, -0.2, 9], // front, left of gate
      [4.2, 9, 6, 9], // front, right of gate
      [-6, -7.4, 6, -7.4],
      [-6, -7.4, -6, 9],
      [6, -7.4, 6, 9],
    ];
    segments.forEach(([x0, z0, x1, z1]) => {
      const w = Math.max(0.24, Math.abs(x1 - x0));
      const d = Math.max(0.24, Math.abs(z1 - z0));
      const wall = riser(w, 1.7, d, boundaryMaterial);
      wall.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
      const coping = riser(w + 0.06, 0.1, d + 0.06, copingMaterial);
      coping.position.set((x0 + x1) / 2, 1.7, (z0 + z1) / 2);
      boundary.add(wall, coping);
    });
    const gate = riser(4.4, 1.6, 0.08, this.material(COLOURS.metal, 0.5, 0.5));
    gate.position.set(2.0, 0, 9);
    boundary.add(gate);
    this.track(boundary, (p) => setGrow(boundary, fin(3.35, 3.75)(p)));

    const lawn = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.05, 3.6), this.material(COLOURS.lawn, 1));
    lawn.position.set(-3.1, 0.03, 7.1);
    lawn.receiveShadow = true;
    const drive = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.04, 3.6), this.material(COLOURS.paving, 0.9));
    drive.position.set(2.9, 0.03, 7.1);
    drive.receiveShadow = true;
    const landscape = new THREE.Group();
    landscape.add(lawn, drive);
    this.track(landscape, (p) => (landscape.visible = p > 3.3));

    const trees = new THREE.Group();
    trees.add(this.tree(-4.4, 7.4, 0.8), this.tree(-4.8, -6.4, 0.9), this.tree(4.9, -6.2, 0.75));
    this.track(trees, (p) => trees.children.forEach((t, i) => {
      const s = fin(3.5 + i * 0.08, 3.85 + i * 0.05)(p);
      t.visible = s > 0.001;
      t.scale.setScalar(Math.max(SMALL, s) * [0.8, 0.9, 0.75][i]);
    }));
  }
}
