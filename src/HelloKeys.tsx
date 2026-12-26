import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { gsap } from "gsap";
import ContactDialog from "./ContactDialog";

const LETTERS = ["H", "E", "L", "L", "O"];

export default function HelloKeys({ email }: { email: string }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [pressed, setPressed] = useState<number[]>([]);
  const press = useRef<(i: number) => void>(() => {});
  const done = pressed.length === LETTERS.length;
  const [open, setOpen] = useState(false);

  // let the last key finish its press before the form appears
  useEffect(() => {
    if (!done) return;
    const timer = setTimeout(() => setOpen(true), 350);
    return () => clearTimeout(timer);
  }, [done]);

  useEffect(() => {
    const mount = mountRef.current!;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return; }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.75; // keeps the cherry key from washing out to pink
    renderer.shadowMap.enabled = true;
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 200);
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04);
    scene.environment = env.texture;
    const sun = new THREE.DirectionalLight("#fff1e4", 2);
    sun.position.set(-6, 10, 6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9 });
    scene.add(sun);

    const things: { dispose: () => void }[] = [];
    const keep = <T extends { dispose: () => void }>(x: T) => { things.push(x); return x; };
    const mesh = (g: THREE.BufferGeometry, m: THREE.Material, y = 0, parent: THREE.Object3D = scene) => {
      const o = new THREE.Mesh(keep(g), keep(m));
      o.position.y = y;
      o.castShadow = !m.transparent;
      o.receiveShadow = true;
      parent.add(o);
      return o;
    };

    // Machined base plate
    mesh(new RoundedBoxGeometry(11.6, 0.6, 2.9, 6, 0.25),
      new THREE.MeshStandardMaterial({ color: "#3a3336", metalness: 0.85, roughness: 0.38 }), -0.55);

    const keys = LETTERS.map((letter, i) => {
      const cap = mesh(new RoundedBoxGeometry(1.9, 0.95, 1.9, 6, 0.22),
        new THREE.MeshStandardMaterial({ color: i === 4 ? "#a32a49" : "#efe4da", roughness: 0.55 }), 0.35);
      cap.position.x = (i - 2) * 2.2;
      cap.userData.index = i;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 256;
      const c = canvas.getContext("2d")!;
      c.fillStyle = i === 4 ? "#f6ece4" : "#2c0813";
      c.font = "600 130px 'Space Grotesk', Arial, sans-serif";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(letter, 128, 136);
      const map = keep(new THREE.CanvasTexture(canvas));
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 8;
      const legend = mesh(new THREE.PlaneGeometry(1.5, 1.5),
        new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.6 }), 0.478, cap);
      legend.rotation.x = -Math.PI / 2;
      return cap;
    });

    let frame = 0;
    const render = () => { frame = 0; renderer.render(scene, camera); };
    const request = () => { if (!frame) frame = requestAnimationFrame(render); };
    press.current = (i) => {
      gsap.fromTo(keys[i].position, { y: 0.35 },
        { y: 0.02, duration: still ? 0 : 0.09, yoyo: true, repeat: 1, overwrite: true, onUpdate: request });
      setPressed((p) => (p.includes(i) ? p : [...p, i]));
    };

    const ray = new THREE.Raycaster(), point = new THREE.Vector2();
    const click = (e: MouseEvent) => {
      const b = renderer.domElement.getBoundingClientRect();
      point.set(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2);
      ray.setFromCamera(point, camera);
      const hit = ray.intersectObjects(keys, true)[0];
      if (!hit) return;
      const cap = hit.object.userData.index === undefined ? hit.object.parent! : hit.object;
      press.current(cap.userData.index);
    };
    renderer.domElement.addEventListener("click", click); // click ignores scroll swipes

    const sizes = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const distance = Math.max(14, 6.4 / (Math.tan(THREE.MathUtils.degToRad(14)) * camera.aspect));
      camera.position.set(0, distance * 0.78, distance * 0.63);
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();
      request();
    });
    sizes.observe(mount);
    document.fonts?.ready.then(request);

    return () => {
      cancelAnimationFrame(frame);
      frame = -1;
      sizes.disconnect();
      renderer.domElement.removeEventListener("click", click);
      gsap.killTweensOf(keys.map((k) => k.position));
      things.forEach((t) => t.dispose());
      room.dispose();
      env.dispose();
      pmrem.dispose();
      sun.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const type = (e: React.KeyboardEvent) => {
    const k = e.key.toUpperCase();
    // the second L press goes to the second L key
    const i = LETTERS.findIndex((letter, n) => letter === k && !pressed.includes(n));
    if (i >= 0) press.current(i);
  };

  return (
    <div style={{ position: "relative", zIndex: 1, marginBottom: 32 }}>
      <div ref={mountRef} tabIndex={0} role="group" aria-label="Five keys. Type hello." onKeyDown={type}
        style={{ height: "clamp(180px, 34vw, 380px)", cursor: "pointer" }} />
      <p aria-live="polite" style={{ margin: "0 0 16px", opacity: 1 }}>
        {done ? <button type="button" onClick={() => setOpen(true)} style={{ background: "none", border: 0, color: "inherit", font: "inherit", textDecoration: "underline", cursor: "pointer" }}>Hello received. Open the contact form</button>
          : `Tap or type HELLO to open my contact form (${pressed.length}/5)`}
      </p>
      {!done && (
        <button type="button" onClick={() => setOpen(true)}
          style={{ padding: "14px 28px", border: 0, borderRadius: 999, background: "#f6ece4", color: "#2c0813", font: "inherit", fontWeight: 600, cursor: "pointer" }}>
          Contact me
        </button>
      )}
      <ContactDialog open={open} onClose={() => setOpen(false)} email={email} />
    </div>
  );
}