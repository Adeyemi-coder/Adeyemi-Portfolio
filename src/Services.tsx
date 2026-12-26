import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import ContactDialog from "./ContactDialog";
import "./Services.css";

const EMAIL = "adeyemikennedy3@gmail.com";

gsap.registerPlugin(ScrollTrigger);

// free photos from unsplash.com; swap an id to change a picture
const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=2000&q=80`;

const SERVICES = [
  { name: "Business websites", image: "1467232004584-a241de8bcf5d", alt: "A website open on a desktop computer",
    text: "Fast, clear websites for small businesses and companies, made to bring in enquiries." },
  { name: "Hospital and clinic websites", image: "1758575514475-2a84975db58e", alt: "A group of nurses in uniform",
    text: "Your departments, services and appointment requests in one place patients can use." },
  { name: "Clinical apps and systems", image: "1576091160550-2173dba999ef", alt: "A laptop in use beside a stethoscope",
    text: "Calculators, ward workflows, pharmacy records, staff training or any app your clinical team needs." },
  { name: "Dashboards and management systems", image: "1551288049-bebda4e38f71", alt: "Performance charts on a laptop screen",
    text: "Sales, stock, staff and service activity on one screen." },
  { name: "Online stores and ordering", image: "1770013413878-2530e2c3d82b", alt: "A seller checking a parcel with her phone and laptop",
    text: "Customers browse, order and follow progress from their phones." },
  { name: "Custom web applications", image: "1498050108023-c5249f4df085", alt: "Code on a laptop screen",
    text: "Software built around the way your team already works." },
  { name: "Redesign and support", image: "1558655146-d09347e92766", alt: "A design system open on a monitor",
    text: "A slow or dated site rebuilt, then kept up to date." },
];

// writes the chosen service into the form's message box, if it has one that is empty
const fillMessage = (form: HTMLElement, service: string) => {
  const message = form.querySelector("textarea");
  // replace only an empty box or an untouched earlier line, never the visitor's own words
  if (!message || (message.value && !/^I would like to hire you for: [^\n]*\.\s*$/.test(message.value))) return;
  // set it this way so that React forms notice the new value
  Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!
    .call(message, `I would like to hire you for: ${service}.\n\n`);
  message.dispatchEvent(new Event("input", { bubbles: true }));
};

export default function Services() {
  const root = useRef<HTMLElement>(null);
  const curtain = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const form = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const mm = gsap.matchMedia(root);
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const track = root.current!.querySelector<HTMLElement>(".svc-track")!;
      const slides = gsap.utils.toArray<HTMLElement>(".svc");
      track.classList.add("cinema");
      track.style.height = `${slides.length * 100}svh`;

      const film = gsap.timeline({ scrollTrigger: { trigger: track, start: "top top", end: "bottom bottom", scrub: 0.6 } });
      slides.slice(1).forEach((slide, i) => {
        const last = gsap.utils.selector(slides[i]);
        const next = gsap.utils.selector(slide);
        film
          .fromTo(slide, { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1, ease: "power2.inOut" }, i * 1.4 + 0.4)
          .fromTo(next("img"), { yPercent: -35, scale: 1.25 }, { yPercent: 0, scale: 1, duration: 1, ease: "power2.inOut" }, "<")
          .to(last("img"), { yPercent: 18, duration: 1, ease: "power2.inOut" }, "<")
          .to(last(".svc-shade"), { opacity: 1, duration: 1 }, "<")
          .fromTo(next(".svc-rise"), { yPercent: 110 }, { yPercent: 0, duration: 0.6, stagger: 0.08, ease: "power3.out" }, "<0.5");
      });
      film.to({}, { duration: 0.4 });

      return () => {
        track.classList.remove("cinema");
        track.style.height = "";
      };
    });
    return () => mm.revert();
  }, []);

  // keyboard users: scroll to the scene whose button has focus
  const showSlide = (button: HTMLElement) => {
    const track = root.current!.querySelector<HTMLElement>(".cinema");
    if (!track) return;
    const slides = [...track.querySelectorAll(".svc")];
    const i = slides.indexOf(button.closest(".svc")!);
    const travel = track.offsetHeight - innerHeight;
    const end = (slides.length - 1) * 1.4 + 0.4;
    scrollTo({ top: track.getBoundingClientRect().top + scrollY + (travel * i * 1.4) / end, behavior: "instant" });
  };

  // a sheet rises over the screen, your contact form opens, then the sheet lifts away
  const hire = async (service: string) => {
    const sheet = curtain.current!;
    if (busy.current) return;
    const arrive = () => {
      setOpen(true);
      setTimeout(() => fillMessage(form.current!, service), 100);
    };
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return arrive();

    busy.current = true;
    sheet.querySelector("p")!.textContent = service;
    sheet.style.visibility = "visible";
    const move = (from: string, to: string) =>
      sheet.animate([{ clipPath: from }, { clipPath: to }], { duration: 700, easing: "cubic-bezier(0.76, 0, 0.24, 1)", fill: "forwards" }).finished;
    await move("inset(100% 0 0 0)", "inset(0% 0 0 0)");
    arrive();
    await new Promise((done) => setTimeout(done, 250));
    await move("inset(0 0 0% 0)", "inset(0 0 100% 0)");
    sheet.style.visibility = "hidden";
    busy.current = false;
  };

  return (
    <section className="offer" id="services" ref={root}>
      <h2>What I can build for you</h2>
      <div className="svc-track">
        <ul className="svc-stage">
          {SERVICES.map((s) => (
            <li className="svc" key={s.name}>
              <img src={photo(s.image)} alt={s.alt} />
              <span className="svc-shade" aria-hidden="true" />
              <div className="svc-copy">
                <h3><span className="svc-rise">{s.name}</span></h3>
                <div className="svc-mask"><p className="svc-rise">{s.text}</p></div>
                <div className="svc-mask">
                  <button type="button" className="svc-rise svc-hire" onClick={() => hire(s.name)} onFocus={(e) => e.currentTarget.matches(":focus-visible") && showSlide(e.currentTarget)}>
                    <span>Hire me</span>
                    <svg viewBox="0 0 48 16" aria-hidden="true"><path d="M0 8h46M39 1l7 7-7 7" /></svg>
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div className="svc-curtain" ref={curtain} aria-hidden="true"><p /></div>
      <div ref={form}>
        <ContactDialog open={open} onClose={() => setOpen(false)} email={EMAIL} />
      </div>
    </section>
  );
}