import { useEffect, useRef, useState, type FormEvent } from "react";
import ChatScene from "./ChatScene";
import "./ContactDialog.css";

// Paste the access key that Web3Forms emails to you
const ACCESS_KEY = import.meta.env.VITE_WEB3FORMS_ACCESS_KEY;

type Props = { open: boolean; onClose: () => void; email: string };

export default function ContactDialog({ open, onClose, email }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "failed">("idle");
  const [reason, setReason] = useState("");

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setStatus("idle");
      dialog.showModal();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    data.set("access_key", ACCESS_KEY);
    data.set("subject", "Hello from your portfolio");
    setStatus("sending");
    try {
      const response = await fetch("https://api.web3forms.com/submit", {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
      });
      const result = await response.json().catch(() => ({}));
      const ok = response.ok && result.success === true;
      setReason(result.message ?? `Error ${response.status}.`);
      setStatus(ok ? "sent" : "failed");
    } catch {
      setReason("The form service could not be reached.");
      setStatus("failed");
    }
  };

  const gmail = `https://mail.google.com/mail/?view=cm&to=${email}`;

  return (
    <dialog ref={ref} className="hello-dialog" onClose={onClose} aria-labelledby="hello-title">
      <button type="button" className="hello-close" onClick={onClose} aria-label="Close">
        ×
      </button>
      {open && <ChatScene />}
      <div className="hello-body">
        <h3 id="hello-title">Hello! Let’s talk.</h3>
        {status === "sent" ? (
          <div role="status">Thank you. Your message is on its way.</div>
        ) : (
          <form onSubmit={submit}>
            <label>
              Your name
              <input name="name" required autoComplete="name" />
            </label>
            <label>
              Your email
              <input name="email" type="email" required autoComplete="email" />
            </label>
            <label>
              Message
              <textarea name="message" rows={4} required />
            </label>
            <button type="submit" disabled={status === "sending"}>
              {status === "sending" ? "Sending…" : "Send message"}
            </button>
            {status === "failed" && (
              <div role="alert">
                That didn’t send. {reason}{" "}
                <a href={gmail} target="_blank" rel="noreferrer">Email me with Gmail</a> or write to {email}.
              </div>
            )}
          </form>
        )}
      </div>
    </dialog>
  );
}