import { useEffect, useRef } from "react";

// three scenes, from the visitor's problem to the fix: each shape the particles make, and the words under it
const SCENES = [
  { shape: "TANGLE", text: "Orders lost in chats. Records in three places. A website that’s painful to use on a phone." },
  { shape: "LINES", text: "I find where the work gets stuck, then design the simplest system that fixes it." },
  { shape: "SOLVED", text: "You get clear, working software that your customers and staff can actually use." },
];

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (n: number) => n * n * (3 - 2 * n);

// draws a word, a tangle or straight lines off screen, then returns `count` points that lie on it
function pointsFor(shape: string, w: number, h: number, count: number, room = w) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext("2d", { willReadFrequently: true })!;
  const mid = h * 0.42;
  if (shape === "TANGLE" || shape === "LINES") {
    const tall = Math.min(h * 0.18, w * 0.35);
    c.lineWidth = Math.max(4, w / 260);
    c.beginPath();
    if (shape === "TANGLE") {
      for (let t = 0; t <= Math.PI * 2; t += 0.01)
        c.lineTo(w * (0.5 + 0.28 * Math.sin(3 * t) + 0.12 * Math.sin(11 * t)), mid + tall * (0.8 * Math.sin(5 * t + 1) + 0.35 * Math.cos(13 * t)));
    } else {
      for (const y of [-0.6, 0, 0.6]) {
        c.moveTo(w * 0.12, mid + y * tall);
        c.lineTo(w * 0.88, mid + y * tall);
      }
    }
    c.stroke();
  } else {
    const font = (size: number) => `700 ${size}px "Space Grotesk", Arial, sans-serif`;
    c.font = font(100);
    c.font = font(Math.min((room * 0.9 * 100) / c.measureText(shape).width, h * 0.42));
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(shape, room / 2, mid);
  }
  const data = c.getImageData(0, 0, w, h).data;
  const found: [number, number][] = [];
  for (let y = 0; y < h; y += 3)
    for (let x = 0; x < w; x += 3) if (data[(y * w + x) * 4 + 3] > 128) found.push([x, y]);
  // spread the particles evenly over the shape
  return Array.from({ length: count }, (_, i) => found[Math.floor((i * found.length) / count)] ?? [w / 2, mid]);
}

export default function Story() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const section = root.current!, el = canvas.current!;
    const c = el.getContext("2d");
    const portrait = section.querySelector<HTMLElement>(".story-portrait");
    if (!c || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    section.classList.add("live");
    const captions = [...section.querySelectorAll<HTMLElement>(".story-text p")];

    let w = 0, h = 0, frame = 0;
    let targets: [number, number][][] = [];
    let dots: { x: number; y: number; delay: number; angle: number; rose: boolean }[] = [];
    const mouse = { x: -999, y: -999 };

    const build = () => {
      w = el.clientWidth;
      h = el.clientHeight;
      if (!w || !h) return;
      const ratio = Math.min(devicePixelRatio, 2);
      el.width = w * ratio;
      el.height = h * ratio;
      c.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = w < 700 ? 1600 : 4200;
      // on wide screens SOLVED moves over to make room for your portrait
      targets = SCENES.map((s) => pointsFor(s.shape, w, h, count, s.shape === "SOLVED" && w > 800 ? w * 0.66 : w).sort(() => Math.random() - 0.5));
      dots = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        delay: Math.random() * 0.35, angle: Math.random() * Math.PI * 2, rose: Math.random() < 0.18,
      }));
    };

    const draw = (time: number) => {
      frame = requestAnimationFrame(draw);
      if (!dots.length) return;
      const box = section.getBoundingClientRect();
      const at = clamp(-box.top / (box.height - h)) * (SCENES.length - 1);
      const from = Math.min(Math.floor(at), SCENES.length - 2);
      const blend = clamp((at - from - 0.2) / 0.6);
      captions.forEach((p, i) => (p.style.opacity = String(clamp(1.6 - Math.abs(at - i) * 3.2))));

      if (portrait) {
        const shown = clamp((at - 1.55) / 0.4);
        portrait.style.opacity = String(shown);
        portrait.style.translate = `0 ${(1 - shown) * 60}px`;
      }

      c.clearRect(0, 0, w, h);
      for (const rose of [false, true]) {
        c.fillStyle = rose ? "#e0567a" : "#f6ece4";
        dots.forEach((d, i) => {
          if (d.rose !== rose) return;
          const k = ease(clamp((blend - d.delay) / 0.65));
          const scatter = Math.sin(k * Math.PI) * 130; // particles burst outward between shapes
          const [ax, ay] = targets[from][i], [bx, by] = targets[from + 1][i];
          let tx = ax + (bx - ax) * k + Math.cos(d.angle) * scatter + Math.sin(time / 900 + d.angle) * 1.2;
          let ty = ay + (by - ay) * k + Math.sin(d.angle) * scatter + Math.cos(time / 1100 + d.angle) * 1.2;
          const dx = tx - mouse.x, dy = ty - mouse.y, far = Math.hypot(dx, dy);
          if (far < 110 && far > 0) {
            tx += (dx / far) * (110 - far) * 0.8;
            ty += (dy / far) * (110 - far) * 0.8;
          }
          d.x += (tx - d.x) * 0.09;
          d.y += (ty - d.y) * 0.09;
          c.fillRect(d.x, d.y, 2, 2);
        });
      }
    };

    const move = (e: PointerEvent) => {
      const b = el.getBoundingClientRect();
      mouse.x = e.clientX - b.left;
      mouse.y = e.clientY - b.top;
    };
    const leave = () => (mouse.x = mouse.y = -999);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);

    const sizes = new ResizeObserver(() => {
      if (el.clientWidth !== w || Math.abs(el.clientHeight - h) > 120) build();
    });
    let dead = false;
    document.fonts.load('700 100px "Space Grotesk"').finally(() => !dead && sizes.observe(el));
    // only animate while the section is on screen
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(draw);
    });
    seen.observe(section);

    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      sizes.disconnect();
      seen.disconnect();
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      section.classList.remove("live");
    };
  }, []);

  return (
    <section className="story" id="about" ref={root}>
      <div className="story-stage">
        <h2>What I solve</h2>
        <canvas ref={canvas} aria-hidden="true" />
        {/* hidden by itself if the file is missing */}
        <img className="story-portrait" src="/images/portrait-cutout.png" alt="Adeyemi Kehinde"
          onError={(e) => (e.currentTarget.style.display = "none")} />
        <div className="story-text">
          {SCENES.map((s) => <p key={s.shape}>{s.text}</p>)}
        </div>
      </div>
    </section>
  );
}