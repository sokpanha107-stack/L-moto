/**
 * Interactive 3D engine schematic (three.js). Loaded lazily.
 *
 *  - Procedural cut-away: crankcase, crank, rod, piston, cylinder block, head, cam, valves.
 *  - Workbench use: `angle` omitted → static pose, highlights follow the step.
 *  - Lesson use: `angle` (0–720° of crankshaft) → piston, rod, crank, cam (half speed),
 *    valves, gas colour and spark all follow the angle (idealised four-stroke teaching model).
 *  - If `glbUrl` is set (and no `angle`), that .glb is loaded instead.
 *  - Generic illustration only: no measurements, no real valve timing.
 */
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { StepId } from "../types/build";
import { HIGHLIGHT, type Region } from "./Diagrams";

interface Props {
  step: StepId;
  glbUrl: string | null;
  /** Crankshaft angle in degrees (0–720). `null`/undefined = static (workbench) mode. */
  angle?: number | null;
}

// Teaching-model geometry (arbitrary units, not real dimensions).
const CRANK_Y = 0.6;
const CRANK_R = 0.3;
const ROD_L = 0.95;
const HEAD_FLOOR = 2.2;
const PISTON_H = 0.5;

const cycle = (deg: number) => ((deg % 720) + 720) % 720;
const bump = (deg: number, start: number) => {
  const d = cycle(deg - start);
  return d < 180 ? Math.sin((Math.PI * d) / 180) : 0;
};

export default function Engine3D({ step, glbUrl, angle = null }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ setStep: (s: StepId) => void } | null>(null);
  const stepRef = useRef(step);
  stepRef.current = step;
  const angleRef = useRef<number | null>(angle);
  angleRef.current = angle;
  const [error, setError] = useState<string | null>(null);
  const lesson = angle !== null;

  useEffect(() => {
    const el = host.current;
    if (!el) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setError("WebGL is not available on this device.");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.cssText = "width:100%;height:100%;display:block;touch-action:none";
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(4.2, 3.4, 5.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 1.7, 0);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 4;
    controls.maxDistance = 12;
    controls.autoRotate =
      angleRef.current === null && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    controls.autoRotateSpeed = 1.2;
    controls.addEventListener("start", () => {
      controls.autoRotate = false;
    });

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(4, 8, 5);
    scene.add(sun);
    const back = new THREE.DirectionalLight(0x94a3b8, 0.7);
    back.position.set(-5, 3, -4);
    scene.add(back);
    scene.add(new THREE.GridHelper(6, 12, 0x475569, 0x1e293b));

    const group = new THREE.Group();
    scene.add(group);

    const mats: Record<Region, THREE.MeshStandardMaterial[]> = { head: [], cam: [], block: [], piston: [], case: [] };
    const fasteners = new THREE.Group();
    fasteners.visible = false;

    const make = (
      region: Region,
      geo: THREE.BufferGeometry,
      color: number,
      opts: { glass?: boolean } = {},
    ) => {
      const mat = new THREE.MeshStandardMaterial({
        color,
        metalness: 0.35,
        roughness: 0.55,
        transparent: Boolean(opts.glass),
        opacity: opts.glass ? 0.32 : 1,
        depthWrite: !opts.glass,
      });
      mats[region].push(mat);
      const mesh = new THREE.Mesh(geo, mat);
      mesh.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(geo, 30),
          new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.55 }),
        ),
      );
      return mesh;
    };
    const place = (m: THREE.Object3D, x: number, y: number, z: number, parent: THREE.Object3D = group) => {
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    };
    const q = Math.PI / 2;

    // dynamic handles (lesson mode)
    const dyn: {
      piston?: THREE.Object3D;
      rod?: THREE.Object3D;
      web?: THREE.Object3D;
      cam?: THREE.Object3D;
      intake?: THREE.Object3D;
      exhaust?: THREE.Object3D;
      gas?: THREE.Mesh;
      spark?: THREE.Mesh;
    } = {};

    if (glbUrl && angleRef.current === null) {
      new GLTFLoader().load(
        glbUrl,
        (gltf) => group.add(gltf.scene),
        undefined,
        () => setError(`Could not load ${glbUrl}`),
      );
    } else {
      // crankcase + crank
      place(make("case", new THREE.BoxGeometry(2.4, 0.9, 1.5), 0x475569, { glass: true }), 0, 0.45, 0);
      place(make("case", new THREE.CylinderGeometry(0.2, 0.2, 1.9, 32), 0x64748b).rotateX(q), 0, CRANK_Y, 0);
      const web = new THREE.Group();
      web.position.set(0, CRANK_Y, 0);
      const webBox = make("case", new THREE.BoxGeometry(0.16, CRANK_R + 0.12, 0.5), 0x94a3b8);
      webBox.position.set(0, (CRANK_R + 0.12) / 2 - 0.06, 0);
      web.add(webBox);
      const pin = make("case", new THREE.CylinderGeometry(0.1, 0.1, 0.6, 20), 0xe2e8f0).rotateX(q);
      pin.position.set(0, CRANK_R, 0);
      web.add(pin);
      group.add(web);
      dyn.web = web;

      // cylinder block (see-through) + piston + rod
      place(make("block", new THREE.BoxGeometry(1.5, 1.3, 1.1), 0x64748b, { glass: true }), 0, 1.55, 0);
      const piston = make("piston", new THREE.CylinderGeometry(0.48, 0.48, PISTON_H, 32), 0xcbd5e1);
      place(piston, 0, CRANK_Y + CRANK_R + ROD_L, 0);
      dyn.piston = piston;
      const rod = new THREE.Group();
      const rodMesh = make("piston", new THREE.CylinderGeometry(0.07, 0.07, ROD_L, 16), 0x94a3b8);
      rod.add(rodMesh);
      rod.position.set(0, CRANK_Y + (CRANK_R + ROD_L + CRANK_R) / 2 - CRANK_R / 2, 0);
      rod.position.y = (CRANK_Y + CRANK_R + CRANK_Y + CRANK_R + ROD_L) / 2;
      group.add(rod);
      dyn.rod = rod;

      // cylinder head (see-through) + cam + valves + plug
      place(make("head", new THREE.BoxGeometry(1.6, 0.9, 1.2), 0x64748b, { glass: true }), 0, 2.65, 0);
      const cam = new THREE.Group();
      cam.position.set(0, 2.8, 0);
      cam.add(make("cam", new THREE.CylinderGeometry(0.15, 0.15, 1.3, 24), 0xe2e8f0).rotateX(q));
      for (const [lx, lz] of [[0.14, 0.3], [-0.14, -0.3]] as const) {
        const lobe = make("cam", new THREE.CylinderGeometry(0.2, 0.2, 0.12, 24), 0xe2e8f0).rotateX(q);
        lobe.position.set(lx, 0.05, lz);
        cam.add(lobe);
      }
      group.add(cam);
      dyn.cam = cam;

      const valve = (x: number, color: number) => {
        const v = new THREE.Group();
        v.position.set(x, 0, 0);
        const stem = make("head", new THREE.CylinderGeometry(0.04, 0.04, 0.55, 12), color);
        stem.position.y = 2.45;
        const disc = make("head", new THREE.CylinderGeometry(0.14, 0.14, 0.04, 20), color);
        disc.position.y = HEAD_FLOOR;
        v.add(stem, disc);
        group.add(v);
        return v;
      };
      dyn.intake = valve(-0.3, angleRef.current === null ? 0x94a3b8 : 0x38bdf8);
      dyn.exhaust = valve(0.3, angleRef.current === null ? 0x94a3b8 : 0xf87171);
      place(make("head", new THREE.CylinderGeometry(0.07, 0.07, 0.55, 16), 0xe2e8f0), 0, 3.38, 0);

      // gas in the cylinder + spark (lesson mode only)
      if (angleRef.current !== null) {
        const gas = new THREE.Mesh(
          new THREE.CylinderGeometry(0.46, 0.46, 1, 24),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, depthWrite: false }),
        );
        group.add(gas);
        dyn.gas = gas;
        const spark = new THREE.Mesh(
          new THREE.SphereGeometry(0.12, 16, 16),
          new THREE.MeshBasicMaterial({ color: 0xfde047 }),
        );
        spark.position.set(0, 2.32, 0);
        spark.visible = false;
        group.add(spark);
        dyn.spark = spark;
      }

      // fasteners (workbench step C)
      const amber = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
      for (const x of [-0.65, 0.65]) {
        for (const z of [-0.45, 0.45]) {
          const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 6), amber);
          bolt.position.set(x, 3.15, z);
          fasteners.add(bolt);
          const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.12, 6), amber);
          nut.position.set(x * 1.2, 0.96, z);
          fasteners.add(nut);
        }
      }
      group.add(fasteners);
    }

    const setStep = (s: StepId) => {
      if (angleRef.current !== null) return; // lesson mode keeps natural colours
      const hot = HIGHLIGHT[s];
      (Object.keys(mats) as Region[]).forEach((r) =>
        mats[r].forEach((m) => {
          const on = hot.includes(r);
          m.emissive.setHex(on ? 0xf59e0b : 0x000000);
          m.emissiveIntensity = on ? 0.45 : 0;
        }),
      );
      fasteners.visible = s === "C";
    };
    api.current = { setStep };
    setStep(stepRef.current);

    const GAS = {
      intake: new THREE.Color(0x38bdf8),
      comp: new THREE.Color(0xfbbf24),
      power: new THREE.Color(0xef4444),
      exhaust: new THREE.Color(0x94a3b8),
    };

    const pose = (degRaw: number) => {
      const deg = cycle(degRaw);
      const t = (deg * Math.PI) / 180;
      const pinY = CRANK_Y + CRANK_R * Math.cos(t) + Math.sqrt(ROD_L ** 2 - (CRANK_R * Math.sin(t)) ** 2);
      dyn.piston?.position.setY(pinY);
      dyn.web?.rotation.set(0, 0, -t);
      if (dyn.rod) {
        const cx = CRANK_R * Math.sin(t);
        const cy = CRANK_Y + CRANK_R * Math.cos(t);
        const dx = -cx;
        const dy = pinY - cy;
        dyn.rod.position.set(cx / 2, (cy + pinY) / 2, 0);
        dyn.rod.rotation.z = -Math.atan2(dx, dy);
        dyn.rod.scale.y = Math.hypot(dx, dy) / ROD_L;
      }
      dyn.cam?.rotation.set(0, 0, -t / 2); // camshaft turns at half crank speed
      dyn.intake?.position.setY(-bump(deg, 0) * 0.14);
      dyn.exhaust?.position.setY(-bump(deg, 540) * 0.14);

      if (dyn.gas) {
        const top = pinY + PISTON_H / 2;
        const gap = Math.max(0.05, HEAD_FLOOR - top);
        dyn.gas.scale.y = gap;
        dyn.gas.position.y = top + gap / 2;
        const m = dyn.gas.material as THREE.MeshBasicMaterial;
        if (deg < 180) {
          m.color.copy(GAS.intake);
          m.opacity = 0.35;
        } else if (deg < 360) {
          m.color.copy(GAS.intake).lerp(GAS.comp, (deg - 180) / 180);
          m.opacity = 0.35 + 0.35 * ((deg - 180) / 180);
        } else if (deg < 540) {
          m.color.copy(GAS.power).lerp(GAS.exhaust, Math.max(0, (deg - 450) / 90));
          m.opacity = 0.65 - 0.35 * ((deg - 360) / 180);
        } else {
          m.color.copy(GAS.exhaust);
          m.opacity = 0.3;
        }
      }
      if (dyn.spark) dyn.spark.visible = deg >= 354 && deg <= 378;
    };
    if (angleRef.current !== null) pose(angleRef.current);

    const resize = () => {
      const w = el.clientWidth || 1;
      const h = el.clientHeight || 1;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(el);

    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (document.hidden) return;
      if (angleRef.current !== null) pose(angleRef.current);
      controls.update();
      renderer.render(scene, camera);
    };
    tick();

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      api.current = null;
      scene.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
        else mat?.dispose?.();
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [glbUrl, lesson]);

  useEffect(() => {
    api.current?.setStep(step);
  }, [step]);

  if (error) {
    return (
      <div className="absolute inset-0 flex items-center justify-center p-4 text-center text-sm text-amber-200">
        {error}
      </div>
    );
  }
  return <div ref={host} className="absolute inset-0" />;
}
