import { useRef } from 'react';
import { useImageTrail } from '../hooks/useImageTrail';

// Swap these for your real assets in /public/images
const TRAIL_IMAGES = [
  '/images/portrait.jpg',
  '/images/curarith-1.png',
  '/images/curarith-2.png',
  '/images/nclex-1.png',
  '/images/nclex-2.png',
  '/images/ward.jpg',
];

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  useImageTrail({ images: TRAIL_IMAGES, containerRef: heroRef });

  return (
    <section
      ref={heroRef}
      className="relative min-h-screen w-full overflow-hidden bg-ultramarine text-white"
    >
      {/* soft pistachio glow, top-right */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-pistachio/20 blur-3xl"
      />

      <div className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-6 py-24 md:px-10">
        <p className="mb-6 font-body text-[11px] uppercase tracking-[0.28em] text-pistachio">
          Registered Nurse × Software Developer
        </p>

        <h1 className="font-heading text-[clamp(3rem,9vw,7.5rem)] leading-[0.95] tracking-tight">
          The Uncommon
          <br />
          <span className="italic text-vermilion">Frequency</span>
        </h1>

        <p className="mt-8 max-w-xl font-heading text-2xl leading-snug text-white/80 md:text-3xl">
          Building technology that makes healthcare{' '}
          <span className="text-pistachio">safer</span>,{' '}
          <span className="text-pistachio">faster</span>, and{' '}
          <span className="text-pistachio">more human</span>.
        </p>

        <blockquote className="mt-10 max-w-2xl border-l-2 border-vermilion pl-6 font-body text-base leading-relaxed text-white/70 md:text-lg">
          “I started learning technology because I wanted to do more than work within existing
          healthcare systems. I wanted to understand how those systems are built and how I could
          contribute to making them better.”
        </blockquote>

        <div className="mt-12 flex flex-wrap items-center gap-4">
          <a
            href="#projects"
            className="group inline-flex items-center gap-3 rounded-full bg-vermilion px-7 py-3.5 font-body text-sm font-medium tracking-wide text-white transition-colors hover:bg-vermilion/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-pistachio focus-visible:ring-offset-2 focus-visible:ring-offset-ultramarine"
          >
            View the work
            <span className="transition-transform duration-300 group-hover:translate-x-1">→</span>
          </a>
          <a
            href="#about"
            className="font-body text-sm tracking-wide text-pistachio underline-offset-8 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-pistachio focus-visible:ring-offset-2 focus-visible:ring-offset-ultramarine"
          >
            Read my story
          </a>
        </div>

        <p className="mt-16 font-body text-xs uppercase tracking-[0.24em] text-white/40">
          Move your cursor — the trail is my work
        </p>
      </div>
    </section>
  );
}