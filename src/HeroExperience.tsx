import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import "./HeroExperience.css";

const PHOTO = "/images/portrait-cutout.png";
// [scroll start, scroll end, big line]
const BEATS: [number, number, string][] = [
  [-1, 0.16, "Hi, I’m Kehinde."],
  [0.2, 0.4, "I design it."],
  [0.44, 0.62, "I engineer it."],
  [0.66, 0.84, "I make it move."],
  [0.9, 2, "Software developer."],
];

const vertexShader = `varying vec2 vUv; void main(){ vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const fragmentShader = `
  uniform sampler2D uMap; uniform float uMode, uFade, uXray; uniform vec2 uMouse; varying vec2 vUv;
  float lum(vec2 p){ return dot(texture2D(uMap, p).rgb, vec3(0.3, 0.59, 0.11)); }
  void main(){
    vec4 c = texture2D(uMap, vUv);
    if (c.a < 0.05) discard;
    float l = lum(vUv);
    float edge = smoothstep(0.06, 0.2, abs(l - lum(vUv + vec2(0.004, 0.0))) + abs(l - lum(vUv + vec2(0.0, 0.004))));
    vec3 steel = mix(vec3(0.07, 0.08, 0.11), vec3(0.83, 0.87, 0.92), l) + edge * vec3(0.2, 0.9, 1.0);
    vec2 cell = abs(fract(vUv * vec2(14.0, 18.0)) - 0.5);
    steel *= 1.0 - 0.6 * step(0.47, max(cell.x, cell.y));
    vec3 lines = vec3(1.0, 0.75, 0.55);
    float wire = max(edge, step(0.47, max(cell.x, cell.y)) * 0.5);
    float reveal = 1.0 - smoothstep(0.1, 0.13, distance(vUv * vec2(0.8, 1.0), uMouse * vec2(0.8, 1.0)));
    if (uMode < 0.5) gl_FragColor = vec4(mix(c.rgb, steel, max(reveal, uXray)), c.a * uFade);
    else if (uMode < 1.5) gl_FragColor = vec4(steel, c.a * uFade);
    else gl_FragColor = vec4(lines, wire * c.a * uFade);
  }`;

export default function HeroExperience() {
  const heroRef = useRef<HTMLElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const hero = heroRef.current!;
    const beats = [...hero.querySelectorAll<HTMLElement>(".beat")];
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true }); }
    catch { setFailed(true); return; }
    renderer.domElement.className = "story-canvas";
    hero.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
    camera.position.z = 10;
    const viewH = 20 * Math.tan(THREE.MathUtils.degToRad(17.5));
    const rig = new THREE.Group();
    scene.add(rig);

    const geometry = new THREE.PlaneGeometry(1, 1);
    const mouse = new THREE.Vector2(-9, -9);
    const map = { value: null as THREE.Texture | null };
    const xray = { value: 0 };
    // 0: photo, 1: robot layer, 2: blueprint layer
    const layers = [0, 1, 2].map((mode) => {
      const material = new THREE.ShaderMaterial({
        vertexShader, fragmentShader, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        uniforms: { uMap: map, uMode: { value: mode }, uFade: { value: 0 }, uMouse: { value: mouse }, uXray: xray },
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.renderOrder = 3 - mode;
      rig.add(mesh);
      return mesh;
    });

    // Powder burst
    const COUNT = 2600;
    const seeds = new Float32Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(0.3 + Math.random() ** 2);
      seeds.set([v.x, v.y, v.z], i * 3);
    }
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute("position", new THREE.BufferAttribute(seeds, 3));
    const dustMaterial = new THREE.PointsMaterial({
      color: "#ff9d7a", size: 0.045, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const dust = new THREE.Points(dustGeometry, dustMaterial);
    scene.add(dust);

    let story = 0, ratio = 0.8, frame = 0, dead = false;
    const render = () => {
      frame = 0;
      const ease = THREE.MathUtils.smoothstep;
      const apart = ease(story, 0.12, 0.35) * (1 - ease(story, 0.82, 0.96));
      const wide = camera.aspect > 1.2; // text left, portrait right
      const h = Math.min(viewH * (wide ? 0.85 : 0.66), (viewH * camera.aspect * (wide ? 0.55 : 0.95)) / ratio);
      layers.forEach((layer, i) => {
        layer.scale.set(h * ratio, h, 1);
        layer.position.set((i - 1) * -apart * Math.min(1.5, camera.aspect), 0, (1 - i) * apart * 1.6);
        (layer.material as THREE.ShaderMaterial).uniforms.uFade.value = i ? apart : 1;
      });
      rig.position.y = -(viewH - h) / 2;
      rig.position.x = wide ? viewH * camera.aspect * 0.19 : 0;
      rig.rotation.y = -0.65 * apart + Math.sin(story * 9) * 0.12 * apart;
      dust.position.copy(rig.position);
      dust.scale.setScalar(0.6 + story * 7);
      dust.rotation.set(story * 1.5, story * 3, 0);
      dustMaterial.opacity = apart * 0.8;
      renderer.render(scene, camera);
    };
    const request = () => { if (!frame && !dead) frame = requestAnimationFrame(render); };

    const onStory = (e: Event) => {
      story = (e as CustomEvent<number>).detail;
      beats.forEach((el, i) => el.classList.toggle("on", story >= BEATS[i][0] && story < BEATS[i][1]));
      request();
    };
    const move = (e: PointerEvent) => {
      const b = renderer.domElement.getBoundingClientRect();
      const ray = new THREE.Raycaster();
      ray.setFromCamera(new THREE.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2), camera);
      const hit = ray.intersectObject(layers[0])[0];
      if (hit?.uv) mouse.copy(hit.uv); else mouse.set(-9, -9);
      request();
    };
    const leave = () => { mouse.set(-9, -9); request(); };
    const onXray = (e: Event) => { xray.value = (e as CustomEvent<boolean>).detail ? 1 : 0; request(); };
    window.addEventListener("xray", onXray);
    hero.addEventListener("story", onStory);
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerleave", leave);

    const use = (texture: THREE.Texture) => {
      if (dead) return texture.dispose();
      const img = texture.image as HTMLImageElement;
      ratio = img.width / img.height;
      map.value = texture;
      request();
    };
    new THREE.TextureLoader().load(PHOTO, use, undefined, () => setFailed(true));

    const sizes = new ResizeObserver(() => {
      const { clientWidth: w, clientHeight: h } = hero;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      request();
    });
    sizes.observe(hero);

    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      window.removeEventListener("xray", onXray);
      hero.removeEventListener("story", onStory);
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerleave", leave);
      geometry.dispose();
      dustGeometry.dispose();
      dustMaterial.dispose();
      layers.forEach((l) => (l.material as THREE.Material).dispose());
      map.value?.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <section className="experience-hero" id="home" ref={heroRef}>
      {failed && <img className="story-photo" src={PHOTO} alt="Adeyemi Kehinde" />}
      <h1 className="story-sr">Adeyemi Kehinde, software developer</h1>
      {BEATS.map(([, , line], i) => (
        <p className={i ? "beat" : "beat on"} key={line}>{line}</p>
      ))}
      <div className="story-actions">
        <a href="#work">Explore my work</a>
        <a href="#about">About me</a>
      </div>
    </section>
  );
}