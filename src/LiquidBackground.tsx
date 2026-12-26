import { useEffect, useRef } from "react";
import * as THREE from "three";

// A pool of liquid metal at the foot of the portrait
const fragmentShader = `
  uniform float uTime; uniform vec2 uRes; uniform vec3 uDrop;
  float field(vec2 p){
    float x = p.x / uRes.x;
    float edge = smoothstep(0.0, 0.3, x) * smoothstep(1.0, 0.7, x);
    float level = (58.0 + 10.0 * sin(x * 17.0 + uTime * 1.6) + 7.0 * sin(x * 31.0 - uTime * 2.3)) * edge;
    float f = level * level / (p.y * p.y + 1.0);
    for (int i = 0; i < 9; i++) {
      float k = float(i), rise = 0.5 + 0.5 * sin(uTime * (0.5 + 0.07 * k) + k * 2.1);
      vec2 d = p - vec2(uRes.x * (0.2 + 0.075 * k), 30.0 + rise * rise * (55.0 + 9.0 * mod(k, 4.0)));
      float r = 11.0 + mod(k * 7.0, 13.0);
      f += r * r / (dot(d, d) + 1.0);
    }
    vec2 m = p - uDrop.xy;
    return f + uDrop.z * uDrop.z / (dot(m, m) + 1.0);
  }
  void main(){
    vec2 p = gl_FragCoord.xy / uRes;
    p *= uRes;
    float f = field(p);
    vec2 g = vec2(field(p + vec2(1.5, 0.0)) - f, field(p + vec2(0.0, 1.5)) - f);
    float h = sqrt(clamp(1.0 - 1.0 / max(f, 0.001), 0.0, 1.0));
    vec3 n = vec3(-normalize(g + 1e-6) * (1.0 - h), h + 0.12);
    n.xy += 0.25 * vec2(sin(p.y * 0.06 + uTime * 1.8 + sin(p.x * 0.02)), cos(p.x * 0.028 - uTime * 1.3));
    vec3 r = reflect(vec3(0.0, 0.0, -1.0), normalize(n));
    float sky = 0.5 + 0.5 * r.y + 0.12 * sin(r.x * 5.0 + uTime * 0.6);
    vec3 c = mix(vec3(0.12, 0.02, 0.05), vec3(0.72, 0.42, 0.46), smoothstep(0.05, 0.45, sky));
    c = mix(c, vec3(1.0, 0.95, 0.91), smoothstep(0.52, 0.66, sky));
    c = mix(c, vec3(0.3, 0.06, 0.12), smoothstep(0.76, 0.84, sky));
    c += smoothstep(0.55, 0.9, r.x) * vec3(1.0, 0.68, 0.32) * 0.5;
    c += smoothstep(0.55, 0.9, -r.x) * vec3(0.4, 0.85, 1.0) * 0.35;
    float a = smoothstep(0.97, 1.05, f);

    // hex grid: find this pixel's plate and its centre
    vec2 cell = vec2(1.732, 1.0) * 30.0;
    vec2 g1 = mod(p, cell) - cell * 0.5, g2 = mod(p - cell * 0.5, cell) - cell * 0.5;
    vec2 q = dot(g1, g1) < dot(g2, g2) ? g1 : g2;
    vec2 mid = p - q;
    float id = fract(sin(dot(floor(mid), vec2(12.99, 78.23))) * 43758.5);

    // plates lock in as a wave every 7 seconds, or wherever the cursor is
    float phase = mod(uTime - mid.x * 0.003 - id * 0.25, 7.0);
    float t = smoothstep(2.6, 3.0, phase) * (1.0 - smoothstep(5.8, 6.4, phase));
    t = max(t, smoothstep(130.0, 60.0, distance(mid, uDrop.xy)) * step(20.0, uDrop.z));
    t *= step(1.0, field(mid));

    float turn = (1.0 - t) * 1.2;
    q = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * q;
    float d = max(abs(q.y), abs(q.x) * 0.866 + abs(q.y) * 0.5);
    float size = 14.0 * t;
    float plate = (1.0 - smoothstep(size - 0.8, size + 0.8, d)) * step(0.02, t);

    float bevel = smoothstep(size - 4.0, size, d);
    vec3 steel = mix(vec3(0.34, 0.24, 0.28), vec3(0.93, 0.88, 0.87),
                     clamp(0.5 + (q.y - q.x) / 40.0 + 0.25 * sin(mid.x * 0.02 - uTime), 0.0, 1.0));
    steel += 0.05 * sin(q.y * 2.4);                                      // brushed grain
    steel = mix(steel, q.y - q.x > 0.0 ? vec3(1.0) : vec3(0.1, 0.02, 0.05), bevel * 0.75);
    steel *= 1.0 - 0.45 * (1.0 - smoothstep(0.6, 1.4, abs(d - 8.0)));    // panel line
    steel = mix(steel, vec3(1.0, 0.66, 0.25), step(0.82, id) * (1.0 - smoothstep(2.0, 3.2, length(q))));

    float liquid = a * (1.0 - smoothstep(0.3, 0.9, t));
    float alpha = plate + liquid * (1.0 - plate);
    gl_FragColor = vec4(mix(c, steel, plate / max(alpha, 0.001)), alpha);
  }`;

export default function LiquidBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!, hero = canvas.parentElement!;
    const slot = hero.querySelector<HTMLElement>(".experience-photo")!;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ canvas, alpha: true }); } catch { canvas.hidden = true; return; }
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const uniforms = {
      uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
      uDrop: { value: new THREE.Vector3(-999, -999, 0) },
    };
    const scene = new THREE.Scene(), camera = new THREE.Camera();
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      uniforms, fragmentShader, transparent: true,
      vertexShader: "void main(){ gl_Position = vec4(position, 1.0); }",
    });
    scene.add(new THREE.Mesh(geometry, material));

    const target = new THREE.Vector3(-999, -999, 0);
    let frame = 0, visible = true;
    const draw = (ms: number) => {
      uniforms.uTime.value = ms / 1000;
      uniforms.uDrop.value.lerp(target, 0.1);
      renderer.render(scene, camera);
      frame = !still && visible ? requestAnimationFrame(draw) : 0;
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(draw); };

    const resize = () => {
      const h = hero.getBoundingClientRect(), s = slot.getBoundingClientRect();
      const width = Math.min(s.width * 1.5, h.width);
      const left = Math.max(0, Math.min(s.left - h.left - (width - s.width) / 2, h.width - width));
      canvas.style.width = `${width}px`;
      canvas.style.left = `${left}px`;
      renderer.setSize(width, canvas.clientHeight, false); // 1:1 pixels, matching the shader
      uniforms.uRes.value.set(width, canvas.clientHeight);
      wake();
    };
    // The pool reaches up to meet the cursor
    const move = (e: PointerEvent) => {
      const b = canvas.getBoundingClientRect();
      const x = e.clientX - b.left, y = b.bottom - e.clientY;
      const near = x > 0 && x < b.width && y > 0 && y < b.height;
      target.set(x, y, near ? 38 : 0);
    };
    const leave = () => { target.z = 0; };
    hero.addEventListener("pointermove", move);
    hero.addEventListener("pointerdown", move);
    hero.addEventListener("pointerleave", leave);
    hero.addEventListener("pointercancel", leave);
    const sizes = new ResizeObserver(resize);
    sizes.observe(hero);
    sizes.observe(slot);
    const sight = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); });
    sight.observe(hero);

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      hero.removeEventListener("pointermove", move);
      hero.removeEventListener("pointerdown", move);
      hero.removeEventListener("pointerleave", leave);
      hero.removeEventListener("pointercancel", leave);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
    };
  }, []);

  return <canvas ref={ref} className="liquid" aria-hidden="true" />;
}