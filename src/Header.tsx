import { useEffect, useRef, useState, type MouseEvent } from "react";
import ContactDialog from "./ContactDialog";
import "./Header.css";

const EMAIL = "adeyemikennedy3@gmail.com";

// each menu entry has a preview of what is really in that section
const WORK = ["curarith-1", "NCLEX", "TaskPulse", "kitchen"];
const SERVICES = ["Business websites", "Hospital and clinic websites", "Clinical apps and systems", "Dashboards and management", "Online stores and ordering", "Custom web applications", "Redesign and support"];

const LINKS = [
  { label: "Selected work", href: "#work",
    preview: <div className="see-work">{WORK.map((n) => <img key={n} src={`/images/${n}.png`} alt="" />)}</div> },
  { label: "What I solve", href: "#about",
    preview: (
      <svg className="see-solve" viewBox="0 0 400 300">
        <path d="M20 90 C200 0 260 200 120 160 S40 40 220 70 S400 190 250 180 S110 80 200 120 S330 150 380 110" />
        <path d="M20 230 H380" />
        <text x="200" y="280" textAnchor="middle">Tangled, then solved</text>
      </svg>
    ) },
  { label: "Services", href: "#services",
    preview: <ul className="see-services">{SERVICES.map((n) => <li key={n}>{n}</li>)}</ul> },
  { label: "Contact", href: "#contact",
    preview: <div className="see-contact"><div>{[..."HELLO"].map((c, i) => <b key={i}>{c}</b>)}</div><span>Say hello</span></div> },
];

const POINTS = 420;

export default function Header() {
  const [hiring, setHiring] = useState(false);
  const [shown, setShown] = useState(0);
  const menu = useRef<HTMLDialogElement>(null);
  const svg = useRef<SVGSVGElement>(null);

  // the line: a knot at the top of the page, straight by the bottom. Pointing at it smooths it too.
  useEffect(() => {
    const el = svg.current!, path = el.querySelector("path")!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0, solved = 0, pointer = -999;

    const draw = (time: number) => {
      const w = el.clientWidth;
      const room = document.documentElement.scrollHeight - innerHeight;
      const goal = room > 0 ? Math.min(1, scrollY / room) : 1;
      solved = still ? goal : solved + (goal - solved) * 0.08;
      const t0 = still ? 0 : time / 2400;
      let d = "";
      for (let i = 0; i <= POINTS; i++) {
        const t = i / POINTS, x = t * w;
        const near = Math.max(0, 1 - Math.abs(x - pointer) / 140);
        // the knot sits in the middle and fades towards both ends
        const knot = Math.pow(Math.sin(t * Math.PI), 2) * (1 - solved) * (1 - near * near);
        const px = x + knot * 26 * Math.sin(t * 150 + t0 * 2);
        const py = 20 + knot * (12 * Math.cos(t * 150 + t0 * 2) + 5 * Math.sin(t * 47 - t0 * 3));
        d += `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      path.setAttribute("d", d);
      if (!still) frame = requestAnimationFrame(draw);
    };
    const redraw = () => { if (still) frame = requestAnimationFrame(draw); };
    const move = (e: PointerEvent) => (pointer = e.clientY < 140 ? e.clientX - el.getBoundingClientRect().left : -999);

    frame = requestAnimationFrame(draw);
    addEventListener("scroll", redraw, { passive: true });
    addEventListener("resize", redraw);
    addEventListener("pointermove", move);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("scroll", redraw);
      removeEventListener("resize", redraw);
      removeEventListener("pointermove", move);
    };
  }, []);

  const go = (e: MouseEvent, href: string) => {
    e.preventDefault();
    menu.current!.close();
    history.pushState(null, "", href);
    document.querySelector(href)?.scrollIntoView({ behavior: "instant" });
  };

  return (
    <>
      <header className="top">
        <a href="#home" className="top-name">
          {"Adeyemi Kehinde".split("").map((c, i) => <span key={i} aria-hidden="true" style={{ animationDelay: `${i * 0.04}s` }}>{c === " " ? "\u00a0" : c}</span>)}
          <b>Adeyemi Kehinde</b>
        </a>
        <div className="top-actions">
          <button type="button" className="top-menu" aria-haspopup="dialog" onClick={() => menu.current!.showModal()}>Menu</button>
          <button type="button" className="top-hire" onClick={() => setHiring(true)}>Hire me</button>
        </div>
        <svg ref={svg} className="top-line" aria-hidden="true"><path pathLength={1} /></svg>
      </header>

      <dialog ref={menu} className="menu" aria-label="Menu">
        <button type="button" className="menu-close" onClick={() => menu.current!.close()}>Close</button>
        <div className="menu-pictures" aria-hidden="true">
          {LINKS.map((l, i) => <div key={l.href} className={i === shown ? "on" : undefined}>{l.preview}</div>)}
        </div>
        <nav aria-label="Main">
          {LINKS.map((l, i) => (
            <a key={l.href} href={l.href} style={{ animationDelay: `${0.25 + i * 0.08}s` }}
              onClick={(e) => go(e, l.href)} onPointerEnter={() => setShown(i)} onFocus={() => setShown(i)}>
              {l.label}
            </a>
          ))}
        </nav>
        <p>
          <a href="https://github.com/Adeyemi-coder" target="_blank" rel="noreferrer">GitHub</a>
          <a href="https://www.linkedin.com/in/adeyemi-kehinde-rn/" target="_blank" rel="noreferrer">LinkedIn</a>
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
        </p>
      </dialog>

      <ContactDialog open={hiring} onClose={() => setHiring(false)} email={EMAIL} />
    </>
  );
}