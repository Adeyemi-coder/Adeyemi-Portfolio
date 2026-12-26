import { useEffect, useRef, type FocusEvent } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import HelloKeys from "./HelloKeys";
import Services from "./Services";
import Story from "./Story";
import Journey from "./Journey";
import Process from "./Process";
import "./PortfolioSections.css";

gsap.registerPlugin(ScrollTrigger);

const PROJECTS = [
  { name: "Curarith", about: "A clinical calculator for dosage calculations, fluid management and practical nursing workflows.", image: "/images/curarith-1.png", link: "https://verdant-calculator.vercel.app/" },
  { name: "NCLEX Clinical Master", about: "Question practice, answer review, bookmarks and learning history for nursing examinations.", image: "/images/NCLEX.png", link: "https://nclex-quiz-app.vercel.app/#/" },
  { name: "TaskPulse", about: "Task management that connects everyday planning with clinical shift organisation.", image: "/images/TaskPulse.png", link: "https://taskpulse-ten-eta.vercel.app/#board" },
  { name: "Kenneth’s Kitchen", about: "Responsive food ordering with order tracking and order history.", image: "/images/kitchen.png", link: "https://kenneth-kitchen.vercel.app/" },
  { name: "Paginated Registration Form", about: "A multi-step registration form with paginated sections and field validation.", image: "/images/paginated.png", link: "https://adeyemi-coder.github.io/paginated-registration-form/" },
  { name: "Kenneth Motors", about: "A luxury automotive e-commerce showcase with featured vehicle listings, customization options and client testimonials.", image: "/images/motors.png", link: "https://adeyemi-coder.github.io/E-commerce-website-motor-/" },
  { name: "Medication Board", about: "A pharmacy management dashboard for medicine inventory, dispensing logs, patient records and stock analytics.", image: "/images/Medication.png", link: "https://adeyemi-coder.github.io/Medication-board/" },
];
const EMAIL = "adeyemikennedy3@gmail.com";

export default function PortfolioSections() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mm = gsap.matchMedia(root);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.utils.toArray<HTMLElement>(".portfolio h2").forEach((h) => {
        gsap.from(h, { y: 48, opacity: 0, duration: 1, ease: "power4.out", scrollTrigger: { trigger: h, start: "top 92%" } });
      });
    });
    // wide screens: scrolling down slides the projects sideways, like a gallery wall
    mm.add("(min-width: 801px) and (prefers-reduced-motion: no-preference)", () => {
      const track = root.current!.querySelector<HTMLElement>(".work-track")!;
      const rail = track.querySelector<HTMLElement>(".work-rail")!;
      const distance = () => rail.scrollWidth - rail.parentElement!.clientWidth;
      const size = () => (track.style.height = `${distance() + innerHeight}px`);
      track.classList.add("sideways");
      size();
      ScrollTrigger.addEventListener("refreshInit", size);
      gsap.to(rail, { x: () => -distance(), ease: "none",
        scrollTrigger: { trigger: track, start: "top top", end: "bottom bottom", scrub: 0.6, invalidateOnRefresh: true } });
      return () => {
        ScrollTrigger.removeEventListener("refreshInit", size);
        track.classList.remove("sideways");
        track.style.height = "";
      };
    });
    return () => mm.revert();
  }, []);

  // keyboard users: bring the focused project into view
  const reveal = (e: FocusEvent<HTMLAnchorElement>) => {
    const track = e.currentTarget.closest<HTMLElement>(".sideways");
    if (!track || !e.currentTarget.matches(":focus-visible")) return;
    const rail = track.querySelector<HTMLElement>(".work-rail")!;
    const distance = rail.scrollWidth - rail.parentElement!.clientWidth;
    const item = e.currentTarget.closest<HTMLElement>("article")!;
    const first = rail.firstElementChild as HTMLElement;
    scrollTo({ top: track.getBoundingClientRect().top + scrollY + Math.min(distance, item.offsetLeft - first.offsetLeft), behavior: "instant" });
  };

  return (
    <div className="portfolio" ref={root}>
      <Story />

      <Journey />

      <Services />

      <Process />

      <section className="projects" id="work">
        <div className="work-track">
          <div className="work-stage">
            <h2>Selected work</h2>
            <div className="work-rail">
              {PROJECTS.map((p) => (
                <article className="work" key={p.name}>
                  <a className="work-shot" href={p.link} target="_blank" rel="noreferrer" onFocus={reveal} aria-label={`Open ${p.name}`}>
                    <img src={p.image} alt={`Screenshot of ${p.name}`} />
                  </a>
                  <h3>{p.name}</h3>
                  <p>{p.about}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="contact" id="contact">
        <h2>Let’s get in touch</h2>
        <HelloKeys email={EMAIL} />
        <footer>
          <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
          <a href="https://github.com/Adeyemi-coder" target="_blank" rel="noreferrer">GitHub</a>
          <a href="https://www.linkedin.com/in/adeyemi-kehinde-rn/" target="_blank" rel="noreferrer">LinkedIn</a>
          <a href="#home">Back to top</a>
          <p>Adeyemi Kehinde © 2026</p>
        </footer>
      </section>
    </div>
  );
}