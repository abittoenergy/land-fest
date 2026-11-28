import { useState, type FormEvent } from "react";
import { WA_GROUP, type Role } from "../config";

export type { Role };

type Props = { role: Role; onRole: (r: Role) => void };

type FieldErrors = { name?: string; email?: string; phone?: string };

export function RegisterForm({ role, onRole }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [fail, setFail] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const next: FieldErrors = {};
    if (name.trim().length < 2) next.name = "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = "Enter a valid email address.";
    if (phone.replace(/\D/g, "").length < 10) next.phone = "Enter a valid phone number.";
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
      window.location.assign(WA_GROUP);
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
        <label htmlFor="f-phone">Phone number</label>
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

      {fail && <p className="form__fail">{fail}</p>}

      <button type="submit" className="btn btn--accent btn--block" disabled={busy}>
        {busy ? "Saving…" : "Register"}
      </button>
    </form>
  );
}
