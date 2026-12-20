/**
 * Interactive 3D engine schematic (three.js). Loaded lazily from WorkbenchView.
 *
 *  - Procedural cut-away: crankcase, cylinder block, piston, cylinder head, camshaft.
 *  - Highlights follow the workbench step (same map as the 2D layout card).
 *  - If `glbUrl` is set, that .glb is loaded instead of the procedural model.
 *  - Illustration only: no measurements, not to scale.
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
}

export default function Engine3D({ step, glbUrl }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ setStep: (s: StepId) => void } | null>(null);
  const stepRef = useRef(step);
  stepRef.current = step;
  const [error, setError] = useState<string | null>(null);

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
    controls.autoRotate = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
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

    const part = (
      region: Region,
      geo: THREE.BufferGeometry,
      color: number,
      pos: [number, number, number],
      opts: { glass?: boolean; rotX?: number } = {},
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
      mesh.position.set(...pos);
      if (opts.rotX) mesh.rotation.x = opts.rotX;
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo, 30),
        new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.55 }),
      );
      mesh.add(edges);
      group.add(mesh);
    };

    if (glbUrl) {
      new GLTFLoader().load(
        glbUrl,
        (gltf) => group.add(gltf.scene),
        undefined,
        () => setError(`Could not load ${glbUrl}`),
      );
    } else {
      const q = Math.PI / 2;
      part("case", new THREE.BoxGeometry(2.4, 0.9, 1.5), 0x475569, [0, 0.45, 0]);
      part("case", new THREE.CylinderGeometry(0.32, 0.32, 1.9, 32), 0x64748b, [0, 0.6, 0], { rotX: q });
      part("block", new THREE.BoxGeometry(1.5, 1.3, 1.1), 0x64748b, [0, 1.55, 0], { glass: true });
      part("piston", new THREE.CylinderGeometry(0.48, 0.48, 0.5, 32), 0xcbd5e1, [0, 1.75, 0]);
      part("piston", new THREE.CylinderGeometry(0.07, 0.07, 1.0, 16), 0x94a3b8, [0, 1.05, 0]);
      part("head", new THREE.BoxGeometry(1.6, 0.9, 1.2), 0x64748b, [0, 2.65, 0], { glass: true });
      part("cam", new THREE.CylinderGeometry(0.15, 0.15, 1.3, 24), 0xe2e8f0, [0, 2.8, 0], { rotX: q });
      part("cam", new THREE.CylinderGeometry(0.24, 0.24, 0.12, 24), 0xe2e8f0, [0.08, 2.84, 0.3], { rotX: q });
      part("cam", new THREE.CylinderGeometry(0.24, 0.24, 0.12, 24), 0xe2e8f0, [0.08, 2.84, -0.3], { rotX: q });
      for (const x of [-0.3, 0.3]) {
        part("head", new THREE.CylinderGeometry(0.04, 0.04, 0.55, 12), 0x94a3b8, [x, 2.45, 0]);
        part("head", new THREE.CylinderGeometry(0.14, 0.14, 0.04, 20), 0x94a3b8, [x, 2.2, 0]);
      }
      part("head", new THREE.CylinderGeometry(0.07, 0.07, 0.55, 16), 0xe2e8f0, [0, 3.38, 0]);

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
  }, [glbUrl]);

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
