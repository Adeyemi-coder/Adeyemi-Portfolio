import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ContactDialog from "./ContactDialog";
import "./Process.css";

gsap.registerPlugin(ScrollTrigger);

const EMAIL = "adeyemikennedy3@gmail.com";

// keep these true to how you really work
const STEPS = [
  { title: "Discovery", text: "We start with your operation, not the technology: who does what, where time is lost and what success should look like. You receive a written summary to confirm." },
  { title: "Proposal", text: "A clear document setting out what will be built, what is left out, the price and the timeline. Work begins once you approve it." },
  { title: "Build and review", text: "You follow progress through a working preview, not promises. At agreed points you test it, comment and set priorities." },
  { title: "Launch and handover", text: "Tested on phones and computers, then released. Your team is shown how to use it, and you receive the access details to keep." },
];

// one line, knotted at the top and straight by the end
const LINE = Array.from({ length: 601 }, (_, i) => {
  const t = i / 600;
  const knot = Math.pow(Math.max(0, 1 - t / 0.8), 1.5);
  return `${i ? "L" : "M"}${(40 + 32 * knot * Math.sin(t * 90)).toFixed(1)} ${(t * 1000 + 24 * knot * Math.cos(t * 90)).toFixed(1)}`;
}).join("");

export default function Process() {
  const root = useRef<HTMLElement>(null);
  const [hiring, setHiring] = useState(false);

  useEffect(() => {
    const mm = gsap.matchMedia(root);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.fromTo(".after-line", { clipPath: "inset(0 0 100% 0)" }, {
        clipPath: "inset(0 0 0% 0)", ease: "none",
        scrollTrigger: { trigger: ".after-steps", start: "top 70%", end: "bottom 70%", scrub: 0.5 },
      });
      // each step lights up as the line reaches it
      gsap.utils.toArray<HTMLElement>(".after-steps li").forEach((step) => {
        gsap.fromTo(step, { opacity: 0.18, x: 32 }, {
          opacity: 1, x: 0, ease: "none",
          scrollTrigger: { trigger: step, start: "top 85%", end: "top 60%", scrub: true },
        });
      });
    });
    return () => mm.revert();
  }, []);

  return (
    <section className="after" id="process" ref={root}>
      <h2>A clear process, from first conversation to launch.</h2>
      <div className="after-steps">
        <svg className="after-line" viewBox="0 0 80 1000" preserveAspectRatio="none" aria-hidden="true"><path d={LINE} /></svg>
        <ol>
          {STEPS.map((s) => (
            <li key={s.title}>
              <h3>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
      <button type="button" onClick={() => setHiring(true)}>Book a discovery conversation</button>
      <ContactDialog open={hiring} onClose={() => setHiring(false)} email={EMAIL} />
    </section>
  );
}