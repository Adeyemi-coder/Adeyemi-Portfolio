import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

// Four glossy objects that float in the corners of a section
export default function Floating3D() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); } catch { return; }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.z = 12;
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04);
    scene.environment = env.texture;

    const gloss = (color: string, metalness = 0.2) =>
      new THREE.MeshPhysicalMaterial({ color, metalness, roughness: 0.18, clearcoat: 1 });

    const heart = new THREE.Shape();
    heart.moveTo(0, -1);
    heart.bezierCurveTo(-1.8, 0.2, -0.9, 1.5, 0, 0.6);
    heart.bezierCurveTo(0.9, 1.5, 1.8, 0.2, 0, -1);

    const flower = new THREE.Group();
    const petal = new THREE.SphereGeometry(0.52, 48, 48);
    const pink = gloss("#c95bd8");
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(petal, pink);
      m.position.set(Math.cos(i * 1.047) * 0.7, Math.sin(i * 1.047) * 0.7, 0);
      m.scale.z = 0.5;
      flower.add(m);
    }
    flower.add(new THREE.Mesh(petal, gloss("#ffc247")));

    const objects: THREE.Object3D[] = [
      new THREE.Mesh(new THREE.TorusKnotGeometry(0.7, 0.26, 160, 24), gloss("#d9d4d6", 1)),
      flower,
      new THREE.Mesh(new THREE.ExtrudeGeometry(heart, { depth: 0.3, bevelSize: 0.22, bevelThickness: 0.25, bevelSegments: 12, curveSegments: 40 }), gloss("#c21f3a")),
      new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 0), gloss("#4d74ff", 0.7)),
    ];
    scene.add(...objects);

    const mouse = new THREE.Vector2();
    let halfW = 5, frame = 0, visible = false;
    const draw = (ms: number) => {
      const t = still ? 0 : ms / 1000;
      const halfH = 12 * Math.tan(THREE.MathUtils.degToRad(17.5));
      objects.forEach((o, i) => {
        const side = i % 2 ? 1 : -1, row = i < 2 ? 1 : -1;
        o.position.set(side * halfW * 0.82 + mouse.x * (0.2 + i * 0.1),
          row * halfH * 0.62 + Math.sin(t * 0.9 + i * 1.7) * 0.3 - mouse.y * 0.3, 0);
        o.rotation.set(Math.sin(t * 0.5 + i) * 0.5 + mouse.y * 0.4, t * 0.35 + i + mouse.x * 0.6, i * 0.3);
        o.scale.setScalar(halfW < 3 ? 0.45 : 0.85);
      });
      renderer.render(scene, camera);
      frame = visible && !still ? requestAnimationFrame(draw) : 0;
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(draw); };

    const size = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = canvas;
      if (!w || !h) return;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      halfW = 12 * Math.tan(THREE.MathUtils.degToRad(17.5)) * camera.aspect;
      wake();
    });
    size.observe(canvas);
    const sight = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); });
    sight.observe(canvas);
    const move = (e: PointerEvent) =>
      mouse.set(e.clientX / window.innerWidth - 0.5, e.clientY / window.innerHeight - 0.5);
    window.addEventListener("pointermove", move);

    return () => {
      cancelAnimationFrame(frame);
      size.disconnect();
      sight.disconnect();
      window.removeEventListener("pointermove", move);
      scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      });
      room.dispose();
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} className="floating" aria-hidden="true" />;
}
