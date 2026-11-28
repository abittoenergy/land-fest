import { useEffect, useState, type FormEvent } from "react";
import { WA_GROUP, type Role } from "../config";
import { WhatsApp } from "./icons";

export type { Role };

type Props = { role: Role; onRole: (r: Role) => void };

type FieldErrors = { name?: string; email?: string; phone?: string; accept?: string };

export function RegisterForm({ role, onRole }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [accept, setAccept] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [fail, setFail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!done) return;
    const t = window.setTimeout(() => {
      window.location.assign(WA_GROUP);
    }, 2800);
    return () => window.clearTimeout(t);
  }, [done]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: FieldErrors = {};
    if (name.trim().length < 2) next.name = "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Enter a valid email address.";
    if (phone.replace(/\D/g, "").length < 10) next.phone = "Enter a valid phone number.";
    if (!accept) next.accept = "Tick this so we know you'll join the WhatsApp group.";
    setErrors(next);
    setFail("");
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          note: note.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        fields?: FieldErrors;
      };
      if (!res.ok) {
        setErrors(data.fields ?? {});
        setFail(data.error || "Could not save your registration. Please try again.");
        return;
      }
      setDone(true);
    } catch {
      setFail("Could not save your registration. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="form form--done" role="status">
        <h3 className="display">You're registered.</h3>
        <p>
          Next you'll be taken to the PH Land Fest WhatsApp group. On the next screen, tap{" "}
          <strong>Join</strong> or <strong>Accept</strong> — that's how we confirm your spot.
        </p>
        <a className="btn btn--accent btn--block" href={WA_GROUP}>
          <WhatsApp /> Join the WhatsApp group
        </a>
        <p className="note">Redirecting you now. If nothing happens, tap the button above.</p>
      </div>
    );
  }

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
        <label htmlFor="f-email">Email</label>
        <input
          id="f-email"
          type="email"
          inputMode="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={!!errors.email}
          placeholder="you@email.com"
        />
        {errors.email && <span className="err">{errors.email}</span>}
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

      <div className="form__warn">
        <strong>WhatsApp group next</strong>
        After you submit, you'll be redirected to the PH Land Fest WhatsApp group. You need to tap
        Join or Accept on that screen so we can confirm your registration.
      </div>

      <div className={`consent${errors.accept ? " consent--err" : ""}`}>
        <input
          id="f-wa"
          type="checkbox"
          checked={accept}
          onChange={(e) => {
            const on = e.target.checked;
            setAccept(on);
            if (on) setErrors((er) => ({ ...er, accept: undefined }));
          }}
        />
        <label htmlFor="f-wa">
          I understand I'll be redirected to WhatsApp after submitting, and I will tap Join / Accept
          to enter the group.
        </label>
        {errors.accept && <span className="err">{errors.accept}</span>}
      </div>

      {fail && <p className="form__fail">{fail}</p>}

      <button type="submit" className="btn btn--accent btn--block" disabled={busy}>
        <WhatsApp /> {busy ? "Saving…" : "Register and join WhatsApp"}
      </button>
      <p className="note">
        Your details are saved first. Then WhatsApp opens with the group invite — please accept it.
      </p>
    </form>
  );
}
