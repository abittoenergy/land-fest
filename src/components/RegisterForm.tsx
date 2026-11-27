import { useState, type FormEvent } from "react";
import { WhatsApp } from "./icons";

export type Role = "consultant" | "buyer";

// Digits only, international format (wa.me requirement).
export const WHATSAPP = "2347030249971";

type Props = { role: Role; onRole: (r: Role) => void };

export function RegisterForm({ role, onRole }: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (name.trim().length < 2) next.name = "Please enter your full name.";
    if (phone.replace(/\D/g, "").length < 10) next.phone = "Enter a valid phone number.";
    setErrors(next);
    if (Object.keys(next).length) return;

    const who = role === "consultant" ? "a Land Consultant" : "a Land Buyer";
    const text = [
      `Hello PH Land Fest team, I'd like to register as ${who} for 16th–17th Dec 2026.`,
      ``,
      `Name: ${name.trim()}`,
      `Phone: ${phone.trim()}`,
      note.trim() ? `Note: ${note.trim()}` : "",
    ]
      .filter((l, i, a) => l !== "" || a[i - 1] !== "")
      .join("\n");

    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
  };

  return (
    <form className="form" onSubmit={submit} noValidate>
      <fieldset className="field">
        <legend>I'm registering as</legend>
        <div className="seg">
          <input
            type="radio"
            name="role"
            id="r-consultant"
            checked={role === "consultant"}
            onChange={() => onRole("consultant")}
          />
          <label htmlFor="r-consultant">Consultant</label>
          <input
            type="radio"
            name="role"
            id="r-buyer"
            checked={role === "buyer"}
            onChange={() => onRole("buyer")}
          />
          <label htmlFor="r-buyer">Buyer</label>
        </div>
      </fieldset>

      <div className="field">
        <label htmlFor="f-name">Full name</label>
        <input
          id="f-name"
          autoComplete="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          aria-invalid={!!errors.name}
          placeholder="e.g. Ada Okafor"
        />
        {errors.name && <span className="err">{errors.name}</span>}
      </div>

      <div className="field">
        <label htmlFor="f-phone">Phone / WhatsApp number</label>
        <input
          id="f-phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          aria-invalid={!!errors.phone}
          placeholder="+234 …"
        />
        {errors.phone && <span className="err">{errors.phone}</span>}
      </div>

      <div className="field">
        <label htmlFor="f-note">Anything we should know? (optional)</label>
        <textarea id="f-note" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>

      <button type="submit" className="btn btn--accent btn--block">
        <WhatsApp /> Register on WhatsApp
      </button>
      <p className="note">This opens WhatsApp with your details filled in, so our team can confirm your spot.</p>
    </form>
  );
}
