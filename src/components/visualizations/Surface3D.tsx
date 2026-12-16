"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { readPalette } from "@/lib/renderers/canvas";
import { useSettings } from "@/stores/settings";

/**
 * 3D loss landscape (single WebGL context, disposed on unmount).
 * Height is log(1 + L − L_min), rescaled for display; the trajectory uses the same mapping.
 */
export function Surface3D({
  f,
  domain,
  path,
  fkey,
}: {
  f: (x: number, y: number) => number;
  domain: [number, number, number, number];
  path: [number, number][];
  fkey: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const api = useRef<{ setPath: (p: [number, number][]) => void } | null>(null);
  const [failed, setFailed] = useState(false);
  const theme = useSettings((s) => s.theme);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFailed(true);
      return;
    }
    const pal = readPalette();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(el.clientWidth, el.clientHeight);
    el.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, el.clientWidth / el.clientHeight, 0.01, 100);
    camera.position.set(2.2, 2.0, 2.4);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.target.set(0, 0.25, 0);

    const [x0, x1, y0, y1] = domain;
    const N = 90;
    let fmin = Infinity;
    const raw: number[] = [];
    for (let j = 0; j <= N; j++)
      for (let i = 0; i <= N; i++) {
        const v = f(x0 + ((x1 - x0) * i) / N, y0 + ((y1 - y0) * j) / N);
        raw.push(v);
        if (Number.isFinite(v)) fmin = Math.min(fmin, v);
      }
    const g = raw.map((v) => Math.log1p(Math.max(0, v - fmin)));
    const gmax = Math.max(...g.filter(Number.isFinite), 1e-9);
    const H = (x: number, y: number) => (0.9 * Math.log1p(Math.max(0, f(x, y) - fmin))) / gmax;
    const geo = new THREE.PlaneGeometry(2, 2, N, N);
    const pos = geo.attributes.position;
    const colors: number[] = [];
    const cLo = new THREE.Color(pal.forest);
    const cHi = new THREE.Color(pal.gold);
    for (let k = 0; k < pos.count; k++) {
      const i = k % (N + 1);
      const j = Math.floor(k / (N + 1));
      const h = (0.9 * g[(N - j) * (N + 1) + i]) / gmax;
      pos.setZ(k, Number.isFinite(h) ? h : 0.9);
      const c = cLo.clone().lerp(cHi, Math.min(1, h / 0.9) * 0.8);
      colors.push(c.r, c.g, c.b);
    }
    geo.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: 0.85, metalness: 0.05, transparent: true, opacity: 0.92 }));
    mesh.rotation.x = -Math.PI / 2;
    scene.add(mesh);
    const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.PlaneGeometry(2, 2, 18, 18)), new THREE.LineBasicMaterial({ color: pal.sage, transparent: true, opacity: 0.12 }));
    wire.rotation.x = -Math.PI / 2;
    scene.add(wire);
    scene.add(new THREE.AmbientLight(0xffffff, 0.75));
    const dl = new THREE.DirectionalLight(0xffffff, 1.4);
    dl.position.set(2, 4, 1);
    scene.add(dl);

    const toScene = (x: number, y: number) => new THREE.Vector3(((x - x0) / (x1 - x0)) * 2 - 1, H(x, y) + 0.01, -(((y - y0) / (y1 - y0)) * 2 - 1));
    const lineGeo = new THREE.BufferGeometry();
    const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: pal.ink }));
    scene.add(line);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.025, 16, 16), new THREE.MeshBasicMaterial({ color: pal.gold }));
    scene.add(ball);
    api.current = {
      setPath: (p) => {
        const pts = p.filter(([x, y]) => x >= x0 && x <= x1 && y >= y0 && y <= y1 && Number.isFinite(f(x, y))).map(([x, y]) => toScene(x, y));
        lineGeo.setFromPoints(pts);
        if (pts.length) ball.position.copy(pts[pts.length - 1]);
      },
    };
    api.current.setPath(path);

    let raf = 0;
    const loop = () => {
      controls.update();
      if (!document.hidden) renderer.render(scene, camera);
      raf = requestAnimationFrame(loop);
    };
    loop();
    const ro = new ResizeObserver(() => {
      renderer.setSize(el.clientWidth, el.clientHeight);
      camera.aspect = el.clientWidth / Math.max(1, el.clientHeight);
      camera.updateProjectionMatrix();
    });
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      controls.dispose();
      geo.dispose();
      lineGeo.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      el.removeChild(renderer.domElement);
      api.current = null;
    };
    // rebuild only when the function or theme changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fkey, theme]);

  useEffect(() => {
    api.current?.setPath(path);
  }, [path]);

  if (failed)
    return <div className="flex h-full items-center justify-center p-6 text-center text-[13px] text-ink-dim">WebGL is unavailable in this browser. The 2D contour view shows the same landscape.</div>;
  return <div ref={host} className="h-full w-full" aria-label="3D loss landscape, drag to orbit" role="img" />;
}
