import { useEffect, useRef } from "react";
import * as THREE from "three";

// A customer (left) sends a message to a developer (right)
export default function ChatScene() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current!;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return; }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.shadowMap.enabled = true;
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    const sun = new THREE.DirectionalLight("#fff0e2", 2.2);
    sun.position.set(-4, 8, 6);
    sun.castShadow = true;
    scene.add(new THREE.HemisphereLight("#ffeae0", "#4a1424", 1.6), sun);

    const things: { dispose: () => void }[] = [];
    const add = (g: THREE.BufferGeometry, color: string, x: number, y: number, z: number, parent: THREE.Object3D = scene) => {
      const m = new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
      things.push(g, m);
      const mesh = new THREE.Mesh(g, m);
      mesh.position.set(x, y, z);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const ball = (r: number) => new THREE.SphereGeometry(r, 32, 24);
    const pill = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 8, 24);
    const block = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

    const person = (x: number, shirt: string, side: number) => {
      const body = new THREE.Group();
      body.position.x = x;
      scene.add(body);
      add(pill(0.55, 0.8), shirt, 0, 0.9, -0.3, body);
      const head = new THREE.Group();
      head.position.set(0, 2.35, -0.3);
      body.add(head);
      add(ball(0.52), "#8a5238", 0, 0, 0, head);
      add(ball(0.55), "#1b1010", 0, 0.12, -0.1, head);
      [-0.18, 0.18].forEach((dx) => add(ball(0.055), "#140b0b", dx + side * 0.14, 0, 0.5, head));
      const arm = add(pill(0.14, 0.7), shirt, side * 0.55, 1.2, 0.15, body);
      arm.rotation.set(-1.1, 0, side * 0.35);
      return { head, arm };
    };
    const customer = person(-1.9, "#e6a93a", 1);
    const developer = person(1.9, "#c9395c", -1);

    add(block(6, 0.18, 1.6), "#d9c3b4", 0, 0.75, 0.55);
    add(block(1.3, 0.07, 0.8), "#3a3336", 1.6, 0.88, 0.7);
    const lid = add(block(1.3, 0.85, 0.06), "#3a3336", 1.6, 1.3, 1.12);
    lid.rotation.x = 0.18;
    add(ball(0.09), "#f6ece4", 0, 0, 0.05, lid);
    add(new THREE.CylinderGeometry(0.17, 0.15, 0.34, 24), "#f6ece4", -1, 1.01, 0.8);

    const envelope = new THREE.Group();
    scene.add(envelope);
    add(block(0.8, 0.52, 0.08), "#f6ece4", 0, 0, 0, envelope);
    [-1, 1].forEach((s) => { add(block(0.5, 0.04, 0.02), "#c9395c", s * 0.18, 0.06, 0.05, envelope).rotation.z = s * 0.55; });

    let frame = 0;
    const draw = (ms: number) => {
      const t = still ? 1.6 : ms / 1000;
      const k = (t % 3.2) / 3.2;
      envelope.position.set(-1.4 + k * 2.8, 2.2 + Math.sin(k * Math.PI) * 1.2, 0.4);
      envelope.rotation.set(0, Math.sin(t * 2) * 0.3, (0.5 - k) * 0.5);
      envelope.scale.setScalar(Math.min(1, Math.sin(k * Math.PI) * 2.5));
      customer.head.rotation.y = 0.35 + Math.sin(t) * 0.1;
      developer.head.rotation.y = -0.35 - Math.sin(t * 1.3) * 0.1;
      developer.head.position.y = 2.35 + (k > 0.85 ? Math.sin(t * 16) * 0.05 : 0);
      developer.arm.rotation.x = -1.1 + Math.sin(t * 9) * 0.08; // typing
      renderer.render(scene, camera);
      frame = still ? 0 : requestAnimationFrame(draw);
    };

    const sizes = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.set(0, 3.6, Math.max(9.5, 11 / camera.aspect));
      camera.lookAt(0, 1.7, 0);
      camera.updateProjectionMatrix();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    });
    sizes.observe(mount);

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      things.forEach((x) => x.dispose());
      sun.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    };
  }, []);

  return <div ref={mountRef} className="hello-scene" role="img" aria-label="A customer sending a message to a developer" />;
}
