import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import "./BuildBlocks.css";

const APPS = [
  { name: "Curarith", image: "curarith-1.png", url: "https://verdant-calculator.vercel.app/",
    story: "In nursing, a number is never just a number. A dose or a fluid rate ends up with a real person. I built Curarith to bring those calculations into one calm place, shaped around the way nurses actually work." },
  { name: "NCLEX Clinical Master", image: "NCLEX.png", url: "https://nclex-quiz-app.vercel.app/#/",
    story: "Getting a question wrong is only useful if you come back to it. So this is more than a quiz: you practise, review your answers, bookmark the stubborn ones and watch your history grow." },
  { name: "TaskPulse", image: "TaskPulse.png", url: "https://taskpulse-ten-eta.vercel.app/#board",
    story: "Life doesn’t pause around a shift. TaskPulse puts everyday plans and clinical shifts side by side, so you can see the whole week before it surprises you." },
  { name: "Kenneth’s Kitchen", image: "kitchen.png", url: "https://kenneth-kitchen.vercel.app/",
    story: "Ordering food should feel easy from the first tap to the last. Here you choose, order, follow along and find your past orders when a craving comes back." },
  { name: "Registration Form", image: "paginated.png", url: "https://adeyemi-coder.github.io/paginated-registration-form/",
    story: "Long forms can feel like a chore. I split this one into small steps that check your entries as you go, so finishing feels manageable." },
  { name: "Kenneth Motors", image: "motors.png", url: "https://adeyemi-coder.github.io/E-commerce-website-motor-/",
    story: "Some things deserve a showroom. Kenneth Motors gives each featured car room to breathe, with options to explore and space for what clients have to say." },
  { name: "Medication Board", image: "Medication.png", url: "https://adeyemi-coder.github.io/Medication-board/",
    story: "Behind every dispensed medicine is a trail worth keeping. This dashboard brings stock, dispensing logs, patient records and analytics into one view." },
];

const COLS = 96, ROWS = 60, COUNT = COLS * ROWS;

export default function BuildBlocks() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const show = useRef<(i: number) => void>(() => {});

  useEffect(() => { show.current(active); }, [active]);
  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setActive((a) => (a + 1) % APPS.length), 9000);
    return () => clearInterval(timer);
  }, [auto]);

  useEffect(() => {
    const mount = mountRef.current!;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); } catch { return; }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.domElement.style.cssText = "display:block;width:100%;height:100%";
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 1, 1000);

    // Unlit blocks with darker sides keep the screenshot colours true
    const geometry = new THREE.BoxGeometry(0.98, 0.98, 2).toNonIndexed();
    const shade: number[] = [];
    [0.55, 0.45, 0.8, 0.35, 1, 0.3].forEach((v) => { for (let i = 0; i < 6; i++) shade.push(v, v, v); });
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(shade, 3));
    const material = new THREE.MeshBasicMaterial({ vertexColors: true });
    const mesh = new THREE.InstancedMesh(geometry, material, COUNT);
    mesh.frustumCulled = false;
    const tilt = new THREE.Group();
    tilt.add(mesh);
    scene.add(tilt);

    // The sharp screenshot fades in once the blocks have landed
    const sharpMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 });
    const sharp = new THREE.Mesh(new THREE.PlaneGeometry(COLS, ROWS), sharpMaterial);
    sharp.position.z = 2.2;
    tilt.add(sharp);

    const blocks = Array.from({ length: COUNT }, (_, i) => ({
      home: new THREE.Vector3((i % COLS) - COLS / 2 + 0.5, ROWS / 2 - 0.5 - Math.floor(i / COLS), 0),
      pos: new THREE.Vector3().randomDirection().multiplyScalar(120),
      vel: new THREE.Vector3(),
      color: new THREE.Color("#521327"),
      to: new THREE.Color("#521327"),
    }));

    const textures: (THREE.Texture | null)[] = APPS.map(() => null);
    const colours: THREE.Color[][] = [];
    let current = 0, since = performance.now(), dead = false, visible = false, frame = 0;

    const apply = () => {
      const list = colours[current], texture = textures[current];
      if (!list || !texture) return;
      sharpMaterial.map = texture;
      sharpMaterial.needsUpdate = true;
      blocks.forEach((b, i) => {
        b.to.copy(list[i]);
        if (!still) b.vel.add(new THREE.Vector3().randomDirection().multiplyScalar(1 + Math.random() * 3));
      });
      since = performance.now();
      wake();
    };
    show.current = (i) => { current = i; sharpMaterial.opacity = 0; apply(); };

    APPS.forEach((app, index) => {
      new THREE.TextureLoader().load(`/images/${app.image}`, (texture) => {
        if (dead) return texture.dispose();
        const img = texture.image as HTMLImageElement;
        // crop to 16:10, keeping the top of the screenshot
        const w = Math.min(img.width, img.height * 1.6), h = w / 1.6;
        const canvas = document.createElement("canvas");
        canvas.width = 960; canvas.height = 600;
        canvas.getContext("2d")!.drawImage(img, (img.width - w) / 2, 0, w, h, 0, 0, 960, 600);
        const small = document.createElement("canvas");
        small.width = COLS; small.height = ROWS;
        const c = small.getContext("2d", { willReadFrequently: true })!;
        c.drawImage(canvas, 0, 0, COLS, ROWS);
        const d = c.getImageData(0, 0, COLS, ROWS).data;
        colours[index] = blocks.map((_, i) => new THREE.Color().setRGB(
          d[i * 4] / 255, d[i * 4 + 1] / 255, d[i * 4 + 2] / 255, THREE.SRGBColorSpace));
        const sharpTexture = new THREE.CanvasTexture(canvas);
        sharpTexture.colorSpace = THREE.SRGBColorSpace;
        sharpTexture.anisotropy = 8;
        textures[index] = sharpTexture;
        texture.dispose();
        if (index === current) apply();
      });
    });

    const mouse = new THREE.Vector2(999, 999);
    const dummy = new THREE.Object3D(), step = new THREE.Vector3();
    let hovering = false;
    const draw = (ms: number) => {
      const settled = still || (!hovering && ms - since > 1700);
      sharpMaterial.opacity += ((settled && sharpMaterial.map ? 1 : 0) - sharpMaterial.opacity) * (still ? 1 : 0.07);
      tilt.rotation.y = still ? -0.12 : -0.18 + Math.sin(ms / 3000) * 0.07;
      tilt.rotation.x = -0.03;
      blocks.forEach((b, i) => {
        if (still) { b.pos.copy(b.home); b.color.copy(b.to); }
        else {
          b.vel.addScaledVector(step.subVectors(b.home, b.pos), 0.018).multiplyScalar(0.85);
          const dx = b.pos.x - mouse.x, dy = b.pos.y - mouse.y, d = Math.hypot(dx, dy) || 1;
          if (d < 12) { b.vel.x += (dx / d) * (12 - d) * 0.05; b.vel.y += (dy / d) * (12 - d) * 0.05; b.vel.z += (12 - d) * 0.09; }
          b.pos.add(b.vel);
          b.color.lerp(b.to, 0.05);
        }
        dummy.position.copy(b.pos);
        dummy.rotation.set(b.vel.y * 0.3, b.vel.x * 0.3, 0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        mesh.setColorAt(i, b.color);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
      renderer.render(scene, camera);
      frame = visible && !still ? requestAnimationFrame(draw) : 0;
    };
    const wake = () => { if (!frame && !dead) frame = requestAnimationFrame(draw); };

    const move = (e: PointerEvent) => {
      const b = mount.getBoundingClientRect();
      const h = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(15));
      mouse.set(((e.clientX - b.left) / b.width - 0.5) * h * camera.aspect, (0.5 - (e.clientY - b.top) / b.height) * h);
      hovering = true;
    };
    const leave = () => { mouse.set(999, 999); hovering = false; };
    mount.addEventListener("pointermove", move);
    mount.addEventListener("pointerleave", leave);
    mount.addEventListener("pointercancel", leave);
    const sizes = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      const t = Math.tan(THREE.MathUtils.degToRad(15));
      camera.position.z = Math.max(36 / t, 54 / (t * camera.aspect));
      camera.updateProjectionMatrix();
      wake();
    });
    sizes.observe(mount);
    const sight = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) { since = performance.now(); wake(); }
    });
    sight.observe(mount);

    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      mount.removeEventListener("pointermove", move);
      mount.removeEventListener("pointerleave", leave);
      mount.removeEventListener("pointercancel", leave);
      textures.forEach((t) => t?.dispose());
      geometry.dispose();
      material.dispose();
      sharp.geometry.dispose();
      sharpMaterial.dispose();
      mesh.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const app = APPS[active];
  return (
    <section className="blocks">
      <div className="blocks-copy">
        <h2>Ideas, built block by block.</h2>
        <div className="blocks-story" key={app.name}>
          <h3>{app.name}</h3>
          <p>{app.story}</p>
          <a href={app.url} target="_blank" rel="noreferrer">Open the app</a>
        </div>
        <div className="blocks-tabs">
          {APPS.map((a, i) => (
            <button key={a.name} type="button" aria-pressed={i === active}
              onClick={() => { setAuto(false); setActive(i); }}>{a.name}</button>
          ))}
        </div>
      </div>
      <div className="blocks-stage" ref={mountRef} role="img" aria-label={`Screenshot of ${app.name}`} />
    </section>
  );
}