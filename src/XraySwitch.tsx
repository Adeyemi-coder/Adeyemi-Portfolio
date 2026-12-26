import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import "./XraySwitch.css";

export default function XraySwitch() {
  const [on, setOn] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("xray", on);
    window.dispatchEvent(new CustomEvent("xray", { detail: on }));
  }, [on]);

  const flip = () => {
    const change = () => flushSync(() => setOn((v) => !v));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (still || !doc.startViewTransition) change();
    else doc.startViewTransition(change); // the CSS wipes the new view down the screen
  };

  return (
    <button type="button" className="xray-switch" role="switch" aria-checked={on} onClick={flip}>
      <i aria-hidden="true" />
      Beyond the screenshot
    </button>
  );
}
