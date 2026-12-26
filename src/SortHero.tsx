import { useEffect, useRef } from "react";
import "./SortHero.css";

const PHOTO = "/images/portrait-cutout.png";
const SLICES = 72;
const DURATION = 4500; // ms for the whole sort

type Step = { a: number; b: number; swap: boolean };

// shuffle, then record every comparison and swap a real quicksort makes
function plan() {
  const list = Array.from({ length: SLICES }, (_, i) => i);
  for (let i = SLICES - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  const start = [...list];
  const steps: Step[] = [];
  const sort = (lo: number, hi: number) => {
    if (lo >= hi) return;
    let store = lo;
    for (let i = lo; i < hi; i++) {
      const swap = list[i] < list[hi];
      steps.push({ a: i, b: store, swap });
      if (swap) {
        [list[i], list[store]] = [list[store], list[i]];
        store++;
      }
    }
    steps.push({ a: hi, b: store, swap: true });
    [list[hi], list[store]] = [list[store], list[hi]];
    sort(lo, store - 1);
    sort(store + 1, hi);
  };
  sort(0, SLICES - 1);
  return { start, steps };
}

export default function SortHero() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const statusRef = useRef<HTMLSpanElement>(null);
  const replay = useRef(() => {});

  useEffect(() => {
    const canvas = canvasRef.current!, status = statusRef.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const img = new Image();

    let order: number[] = [], steps: Step[] = [];
    let at = 0, comparisons = 0, swaps = 0, began = 0, frame = 0;
    const shown = Array.from({ length: SLICES }, (_, i) => i); // on-screen position of each slice

    const reset = () => {
      const p = plan();
      order = p.start;
      steps = p.steps;
      at = comparisons = swaps = began = 0;
      order.forEach((slice, slot) => (shown[slice] = slot));
      if (still) {
        order = order.map((_, i) => i);
        order.forEach((slice, slot) => (shown[slice] = slot));
        at = steps.length;
      }
    };

    const draw = (now: number) => {
      frame = 0;
      if (!began) began = now + 600;
      const target = still ? steps.length
        : Math.floor(Math.max(0, Math.min(1, (now - began) / DURATION)) * steps.length);
      for (; at < target; at++) {
        const { a, b, swap } = steps[at];
        comparisons++;
        if (swap && a !== b) {
          [order[a], order[b]] = [order[b], order[a]];
          swaps++;
        }
      }

      const w = canvas.clientWidth, h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);
      // fit the whole cutout, standing on the bottom edge
      const scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
      const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
      const left = (w - dw) / 2, slot = dw / SLICES, sw = img.naturalWidth / SLICES;
      const active = at < steps.length ? steps[at] : null;

      let moving = false;
      order.forEach((slice, i) => {
        const distance = i - shown[slice];
        shown[slice] += distance * 0.3;
        if (Math.abs(distance) > 0.01) moving = true;
        const lift = Math.min(26, Math.abs(distance) * 2.5);
        const x = left + shown[slice] * slot, y = h - dh - lift;
        ctx.drawImage(img, slice * sw, 0, sw, img.naturalHeight, x, y, slot + 0.6, dh);
        if (active && (i === active.a || i === active.b)) {
          ctx.fillStyle = i === active.a ? "#ff9a76" : "#7fe7ff";
          ctx.fillRect(x, h - 4, slot, 4);
        }
      });

      status.textContent = active
        ? `quicksort running: ${comparisons} comparisons, ${swaps} swaps`
        : `sorted: ${comparisons} comparisons, ${swaps} swaps`;
      if (active || moving) frame = requestAnimationFrame(draw);
    };
    const wake = () => { if (!frame && img.naturalWidth) frame = requestAnimationFrame(draw); };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio, 2);
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      wake();
    };

    reset();
    img.onload = resize;
    img.onerror = () => (status.textContent = "Portrait not found at " + PHOTO);
    img.src = PHOTO;
    replay.current = () => { if (!still) { reset(); wake(); } };
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      img.onload = img.onerror = null;
    };
  }, []);

  return (
    <section className="so" id="home">
      <div className="so-copy">
        <h1>Adeyemi<br />Kehinde</h1>
        <p className="so-role">Software Developer</p>
        <p className="so-line">I build interfaces people remember, with logic that holds up.</p>
        <div className="so-actions">
          <a href="#work">Explore my work</a>
          <a href="#about">About me</a>
        </div>
      </div>
      <div className="so-stage">
        <button type="button" onClick={() => replay.current()} aria-label="Portrait of Adeyemi Kehinde. Press to shuffle and sort it again.">
          <canvas ref={canvasRef} />
        </button>
        <p className="so-status">
          <span ref={statusRef} />
          <span>Click the portrait to shuffle</span>
        </p>
      </div>
    </section>
  );
}