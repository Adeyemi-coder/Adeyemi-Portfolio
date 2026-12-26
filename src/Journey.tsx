import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./Journey.css";

gsap.registerPlugin(ScrollTrigger);

const CHAPTERS = [
  { title: "Curarith",
    text: "The problem: working out doses and fluids by hand under pressure. My answer: the calculations in one clear tool.",
    shots: [{ file: "curarith-1", name: "Curarith" }] },
  { title: "Learning by building",
    text: "Exam revision, shift planning, food ordering: different problems, each turned into an app you can open and use.",
    shots: [{ file: "NCLEX", name: "NCLEX Clinical Master" }, { file: "TaskPulse", name: "TaskPulse" }, { file: "kitchen", name: "Kenneth’s Kitchen" }] },
];

export default function Journey() {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia(root);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const section = root.current!;
      section.classList.add("is-live");
      const [first, second] = gsap.utils.toArray<HTMLElement>(".chapter");
      const q = gsap.utils.selector(section);
      gsap.timeline({
        defaults: { ease: "power2.inOut", duration: 1 },
        scrollTrigger: { trigger: section, start: "top top", end: "bottom bottom", scrub: 0.6 },
      })
        // a narrow window opens until the Curarith screenshot fills its side
        .fromTo(first.querySelector("figure"), { clipPath: "inset(38% 42% 38% 42% round 12px)" }, { clipPath: "inset(0% 0% 0% 0% round 12px)" })
        .fromTo(first.querySelector("img"), { scale: 1.5 }, { scale: 1 }, "<")
        .to({}, { duration: 0.4 })
        // the next chapter slides across, then its three screens unfold one after another
        .fromTo(second, { clipPath: "inset(0% 0% 0% 100%)" }, { clipPath: "inset(0% 0% 0% 0%)" })
        .to(first.querySelector(".chapter-inner"), { xPercent: -18 }, "<")
        .fromTo(q(".chapter:nth-child(2) figure"), { clipPath: "inset(100% 0% 0% 0% round 12px)" }, { clipPath: "inset(0% 0% 0% 0% round 12px)", stagger: 0.25 }, "<0.5")
        .to({}, { duration: 0.5 });
      return () => section.classList.remove("is-live");
    });
    return () => mm.revert();
  }, []);

  return (
    <section className="journey" id="journey" ref={root} aria-label="From bedside to build">
      <div className="journey-screen">
        {CHAPTERS.map((c) => (
          <article className="chapter" key={c.title}>
            <div className="chapter-inner">
              <div className="chapter-text">
                <h3>{c.title}</h3>
                <p>{c.text}</p>
              </div>
              <div className="chapter-shots">
                {c.shots.map((s) => (
                  <figure key={s.file}><img src={`/images/${s.file}.png`} alt={`${s.name} screenshot`} /></figure>
                ))}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}