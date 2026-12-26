import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./HeroPortal.css";

gsap.registerPlugin(ScrollTrigger);

// The "O" in CODE is a window onto the hero. Scrolling opens it to full screen.
export default function HeroPortal({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const stage = root.current!;
    const mm = gsap.matchMedia();
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const view = stage.querySelector<HTMLElement>(".portal-view")!;
      const word = stage.querySelector<HTMLElement>(".portal-word")!;
      const gap = stage.querySelector<HTMLElement>(".portal-gap")!;
      const ring = stage.querySelector<HTMLElement>(".portal-ring")!;
      stage.classList.add("is-live");
      const state = { p: 0 };

      const apply = () => {
        const keep = 1 - gsap.parseEase("power1.inOut")(Math.min(1, state.p / 0.22));
        // the rest of the scroll plays the story inside the hero
        stage.querySelector(".experience-hero")?.dispatchEvent(
          new CustomEvent("story", { detail: Math.max(0, (state.p - 0.22) / 0.78) }));
        // offset values ignore the word's scaling, so the window stays put
        const left = (word.offsetLeft + gap.offsetLeft) * keep;
        const top = (word.offsetTop + gap.offsetTop) * keep;
        const right = (stage.clientWidth - word.offsetLeft - gap.offsetLeft - gap.offsetWidth) * keep;
        const bottom = (stage.clientHeight - word.offsetTop - gap.offsetTop - gap.offsetHeight) * keep;
        const radius = (gap.offsetHeight / 2) * keep;
        view.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px round ${radius}px)`;
        Object.assign(ring.style, {
          left: `${left}px`, top: `${top}px`, right: `${right}px`, bottom: `${bottom}px`,
          borderRadius: `${radius}px`, opacity: `${Math.min(1, keep * 3)}`,
        });
        gsap.set(word, { scale: 1 + (1 - keep) * 0.7, opacity: keep });
      };

      gsap.to(state, {
        p: 1, ease: "none", onUpdate: apply,
        scrollTrigger: { trigger: stage, start: "top top", end: "+=450%", pin: true, scrub: 0.6, onRefresh: apply },
      });
      apply();
      document.fonts?.ready.then(() => ScrollTrigger.refresh());

      return () => {
        stage.classList.remove("is-live");
        view.style.clipPath = "";
      };
    });
    return () => mm.revert();
  }, []);

  return (
    <div className="portal" ref={root}>
      <div className="portal-word" aria-hidden="true">
        C<span className="portal-gap" />DE
      </div>
      <p className="portal-hint" aria-hidden="true">Scroll to step inside</p>
      <div className="portal-view">{children}</div>
      <div className="portal-ring" aria-hidden="true" />
    </div>
  );
}