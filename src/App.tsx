import { useRef, useState } from "react";
import { Countdown } from "./components/Countdown";
import { useFestAnimations } from "./hooks/useFestAnimations";
import { RegisterForm, WHATSAPP, type Role } from "./components/RegisterForm";
import { Reveal } from "./components/Reveal";
import {
  Arrow,
  Bag,
  Bowl,
  Calendar,
  Car,
  Cash,
  Check,
  Drop,
  Globe,
  Goat,
  Phone,
  Pin,
  Snow,
  Washer,
} from "./components/icons";

const PHONE_DISPLAY = "+234 703 024 9971";
const PHONE_TEL = "+2347030249971";
const MAPS =
  "https://www.google.com/maps/search/?api=1&query=Opal+Event+Center+NTA+Road+Port+Harcourt";

const NAV = [
  ["Prizes", "#prizes"],
  ["Who it's for", "#who"],
  ["How it works", "#how"],
  ["Venue", "#venue"],
  ["FAQ", "#faq"],
] as const;

const PIVOT: Record<Role, { head: React.ReactNode; body: string; cta: string }> = {
  consultant: {
    head: (
      <>
        Sell land. Earn <b>25%</b> commission.
      </>
    ),
    body: "Bring your clients to the Fest on 16th–17th Dec and earn 25% commission on land you sell during the event. Win prizes while you're at it.",
    cta: "Register as a consultant",
  },
  buyer: {
    head: (
      <>
        Buy land. <b>Win</b> exciting prizes.
      </>
    ),
    body: "Make a deposit and pay the balance within 3 months, with no interest. Buy during the Fest and you're in the running for the prizes.",
    cta: "Register as a buyer",
  },
};

const PRIZES = [
  [Car, "Cars"],
  [Cash, "Cash"],
  [Washer, "Washing machine"],
  [Snow, "Hisense air conditioner"],
  [Bag, "Bag of rice"],
  [Drop, "Vegetable oil"],
  [Bowl, "Noodles"],
  [Goat, "Goat"],
] as const;

const STEPS = [
  ["Register", "Tell us who you are, consultant or buyer, and we'll confirm your spot on WhatsApp."],
  ["Show up", "Join us at Opal Event Center, along NTA Road, on 16th or 17th December."],
  ["Sell or buy", "Consultants sell land and earn 25%. Buyers pick their land with a deposit and 3 months to pay."],
  ["Win", "Selling or buying during the Fest puts you in line for the prizes."],
] as const;

const FAQ = [
  [
    "When and where is PH Land Fest?",
    "16th – 17th December 2026 at Opal Event Center, along NTA Road, Port Harcourt.",
  ],
  [
    "How much do consultants earn?",
    "Consultants earn 25% commission on land they sell during the Fest.",
  ],
  [
    "How does payment work for buyers?",
    "Make a deposit, then pay the balance within 3 months. There's no interest on the plan.",
  ],
  [
    "How do I win the prizes?",
    `Consultants win by selling land and buyers win by purchasing during the Fest. Call or WhatsApp ${PHONE_DISPLAY} for the full details on how prizes are awarded.`,
  ],
  [
    "Who is behind PH Land Fest?",
    "PH Land Fest is a Hamrex Properties event. Visit hamrexproperties.org to learn more about the company.",
  ],
] as const;

const MARQUEE = ["Sell land", "Earn more", "Buy land", "Win prizes", "16–17 Dec 2026", "Port Harcourt"];

export default function App() {
  const [role, setRole] = useState<Role>("consultant");
  const [menu, setMenu] = useState(false);
  const pivot = PIVOT[role];
  const root = useRef<HTMLDivElement>(null);
  useFestAnimations(root);

  const goRegister = (r: Role) => {
    setRole(r);
    document.getElementById("register")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div ref={root}>
      <div className="progress" aria-hidden />
      <a className="skip" href="#main">
        Skip to content
      </a>

      {/* ---------- NAV ---------- */}
      <header className="nav">
        <a className="nav__brand" href="#top" aria-label="PH Land Fest home">
          <img src="/img/landfest-logo.png" alt="" width="34" height="44" />
          <span>PH Land Fest</span>
        </a>
        <nav className="nav__links" aria-label="Main">
          {NAV.map(([label, href]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
        </nav>
        <div className="nav__cta">
          <a className="btn btn--outline" href={`tel:${PHONE_TEL}`}>
            Call us
          </a>
          <a className="btn magnetic" href="#register">
            Register
          </a>
        </div>
        <button
          className="nav__burger"
          aria-label="Menu"
          aria-expanded={menu}
          onClick={() => setMenu((m) => !m)}
        >
          <span />
        </button>
        <div className={`nav__sheet${menu ? " open" : ""}`} onClick={() => setMenu(false)}>
          {NAV.map(([label, href]) => (
            <a key={href} href={href}>
              {label}
            </a>
          ))}
          <a className="btn" href="#register">
            Register
          </a>
        </div>
      </header>

      <main id="main">
        {/* ---------- HERO ---------- */}
        <section className="hero" id="top">
          <div className="glow" aria-hidden>
            <div className="glow__blob glow__blob--royal" />
            <div className="glow__blob glow__blob--core" />
            <div className="glow__blob glow__blob--gold" />
            <div className="glow__shade" />
            <div className="glow__grain" />
          </div>

          <div className="container hero__inner">
            <span className="eyebrow">
              <i className="dot" /> 16–17 Dec 2026 · Opal Event Center, PH
            </span>

            <h1 className="display hero__title">
              <span className="line">Sell land.</span>
              <span className="line line--2">Earn more.</span>
            </h1>

            <p className="hero__sub">
              Two days. One venue. Consultants earn more and win prizes by selling land. Buyers win
              prizes by purchasing it.
            </p>

            <div className="pick">
              <div className="pick__tabs" data-role={role} role="tablist" aria-label="Choose your path">
                {(["consultant", "buyer"] as const).map((r) => (
                  <button
                    key={r}
                    role="tab"
                    id={`tab-${r}`}
                    aria-selected={role === r}
                    aria-controls="pick-panel"
                    className="pick__tab"
                    onClick={() => setRole(r)}
                  >
                    {r === "consultant" ? "I'm a consultant" : "I'm a buyer"}
                  </button>
                ))}
              </div>
              <div
                className="pick__panel pick__anim"
                key={role}
                id="pick-panel"
                role="tabpanel"
                aria-labelledby={`tab-${role}`}
              >
                <div>
                  <h2 className="pick__big">{pivot.head}</h2>
                  <p>{pivot.body}</p>
                </div>
                <button className="btn magnetic" onClick={() => goRegister(role)}>
                  {pivot.cta} <Arrow />
                </button>
              </div>
            </div>

            <div className="chips">
              <span className="chip">
                <b>25%</b> commission
              </span>
              <span className="chip">
                <b>3 months</b> to pay
              </span>
              <span className="chip">
                <b>0%</b> interest
              </span>
              <span className="chip">
                <b>Prizes</b> to be won
              </span>
            </div>
          </div>
        </section>

        {/* ---------- MARQUEE ---------- */}
        <div className="marquee-wrap" aria-hidden>
          <div className="marquee">
            <div className="marquee__track">
              {[0, 1].map((k) => (
                <div className="marquee__item" key={k}>
                  {[...MARQUEE, ...MARQUEE].map((t, i) => (
                    <span key={i} style={{ display: "contents" }}>
                      {t} <i />
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ---------- COUNTDOWN ---------- */}
        <section className="section" style={{ paddingTop: 40 }}>
          <div className="container">
            <Reveal>
              <Countdown />
            </Reveal>
          </div>
        </section>

        {/* ---------- PRIZES ---------- */}
        <section className="section" id="prizes" style={{ paddingTop: 20 }}>
          <div className="container">
            <Reveal className="section__head">
              <span className="eyebrow">The prizes</span>
              <h2 className="display section__title">
                Buy land. <span className="grad-text">Win big.</span>
              </h2>
              <p className="section__lead">
                From cars and cash to home appliances and groceries, there's plenty up for grabs
                across the two days.
              </p>
            </Reveal>

            <div className="prizes">
              <Reveal className="prizes__stage">
                <img
                  src="/img/prizes.png"
                  alt="Prizes: a washing machine, Hisense air conditioner, bundles of cash, two cars, a bag of rice, vegetable oil, noodles and a goat"
                  width="700"
                  height="340"
                />
              </Reveal>
              <Reveal className="prizes__list" delay={120}>
                <h3 className="display">What's on the table</h3>
                <ul>
                  {PRIZES.map(([Icon, label]) => (
                    <li key={label}>
                      <Icon /> {label}
                    </li>
                  ))}
                </ul>
                <button className="btn btn--gold magnetic" onClick={() => goRegister("buyer")}>
                  Get in the running <Arrow />
                </button>
              </Reveal>
            </div>
            <p className="fine">Prizes as shown on the PH Land Fest flyer.</p>
          </div>
        </section>

        {/* ---------- WHO ---------- */}
        <section className="section" id="who">
          <div className="container">
            <Reveal className="section__head">
              <span className="eyebrow">Two ways in</span>
              <h2 className="display section__title">
                Whoever you are, <span className="grad-text">you win.</span>
              </h2>
            </Reveal>

            <div className="who">
              <Reveal className="card card--dark spot">
                <span className="card__tag">For consultants</span>
                <div className="display card__stat">
                  <span data-count="25">25</span>
                  <small>%</small>
                </div>
                <h3 className="display">Commission during the Fest</h3>
                <ul>
                  <li>
                    <Check /> Earn 25% commission on land you sell during the Fest
                  </li>
                  <li>
                    <Check /> Win prizes for selling land
                  </li>
                  <li>
                    <Check /> Two days under one roof to meet and close with your clients
                  </li>
                </ul>
                <button className="btn btn--gold magnetic" onClick={() => goRegister("consultant")}>
                  Register as a consultant <Arrow />
                </button>
              </Reveal>

              <Reveal className="card card--light spot" delay={120}>
                <span className="card__tag">For buyers</span>
                <div className="display card__stat">
                  <span data-count="3">3</span>
                  <small>months</small>
                </div>
                <h3 className="display">To pay. Zero interest.</h3>
                <ul>
                  <li>
                    <Check /> Make a deposit and pay the balance within 3 months
                  </li>
                  <li>
                    <Check /> No interest on the payment plan
                  </li>
                  <li>
                    <Check /> Win exciting prizes when you buy during the Fest
                  </li>
                </ul>
                <button className="btn" onClick={() => goRegister("buyer")}>
                  Register as a buyer <Arrow />
                </button>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ---------- HOW ---------- */}
        <section className="section" id="how">
          <div className="container">
            <Reveal className="section__head">
              <span className="eyebrow">How it works</span>
              <h2 className="display section__title">
                Four steps. <span className="grad-text">Two days.</span>
              </h2>
            </Reveal>
            <div className="steps">
              {STEPS.map(([title, text], i) => (
                <Reveal className="step" key={title} delay={i * 90}>
                  <div className="step__n display">0{i + 1}</div>
                  <h4>{title}</h4>
                  <p>{text}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- VENUE ---------- */}
        <section className="section" id="venue" style={{ paddingTop: 20 }}>
          <div className="container">
            <Reveal className="venue spot">
              <div>
                <span className="eyebrow">Save the dates</span>
                <div className="display venue__big" style={{ marginTop: 20 }}>
                  2 days
                  <br />
                  <span className="grad-text">1 Fest</span>
                </div>
              </div>
              <div className="venue__rows">
                <div className="vrow">
                  <span className="vrow__ico">
                    <Calendar />
                  </span>
                  <div>
                    <small>Dates</small>
                    <strong>16th – 17th December 2026</strong>
                  </div>
                </div>
                <a className="vrow" href={MAPS} target="_blank" rel="noopener noreferrer">
                  <span className="vrow__ico">
                    <Pin />
                  </span>
                  <div>
                    <small>Venue · tap for map</small>
                    <strong>Opal Event Center, along NTA Road, Port Harcourt</strong>
                  </div>
                </a>
                <a className="vrow" href={`tel:${PHONE_TEL}`}>
                  <span className="vrow__ico">
                    <Phone />
                  </span>
                  <div>
                    <small>Call us</small>
                    <strong>{PHONE_DISPLAY}</strong>
                  </div>
                </a>
                <a className="vrow" href="https://www.phlandfest.com">
                  <span className="vrow__ico">
                    <Globe />
                  </span>
                  <div>
                    <small>Website</small>
                    <strong>www.phlandfest.com</strong>
                  </div>
                </a>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ---------- REGISTER ---------- */}
        <section className="section" id="register">
          <div className="container reg">
            <Reveal className="reg__side">
              <span className="eyebrow">Secure your spot</span>
              <h2 className="display" style={{ marginTop: 20 }}>
                Get in. <span className="grad-text">Earn or win.</span>
              </h2>
              <p>
                Tell us whether you're coming to sell or to buy. We'll confirm your registration on
                WhatsApp.
              </p>
              <div className="reg__contact">
                <a className="btn btn--ghost" href={`tel:${PHONE_TEL}`} style={{ justifySelf: "start" }}>
                  <Phone /> {PHONE_DISPLAY}
                </a>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <RegisterForm role={role} onRole={setRole} />
            </Reveal>
          </div>
        </section>

        {/* ---------- FAQ ---------- */}
        <section className="section" id="faq" style={{ paddingTop: 20 }}>
          <div className="container">
            <Reveal className="section__head">
              <span className="eyebrow">Questions</span>
              <h2 className="display section__title">Good to know</h2>
            </Reveal>
            <Reveal className="faq">
              {FAQ.map(([q, a]) => (
                <details key={q}>
                  <summary>{q}</summary>
                  <p>{a}</p>
                </details>
              ))}
            </Reveal>
          </div>
        </section>
      </main>

      {/* ---------- FOOTER ---------- */}
      <footer className="footer">
        <div className="container footer__top">
          <a className="parent" href="https://hamrexproperties.org" target="_blank" rel="noopener noreferrer">
            <img src="/img/hamrex-logo.png" alt="Hamrex Properties" width="102" height="38" />
            <span>
              <small>A subsidiary of</small>
              <strong>hamrexproperties.org ↗</strong>
            </span>
          </a>
          <nav className="footer__links" aria-label="Footer">
            {NAV.map(([label, href]) => (
              <a key={href} href={href}>
                {label}
              </a>
            ))}
            <a href="#register">Register</a>
          </nav>
        </div>
        <p className="footer__word" aria-hidden>
          PH Landfest
        </p>
        <div className="footer__legal">
          <div className="container">
            <span>© 2026 PH Land Fest · A Hamrex Properties event</span>
            <span>Opal Event Center, along NTA Road, Port Harcourt · {PHONE_DISPLAY}</span>
          </div>
        </div>
      </footer>

      {/* Mobile quick actions */}
      <div className="dock">
        <a className="btn btn--gold" href="#register">
          Register
        </a>
        <a className="btn btn--ghost" href={`https://wa.me/${WHATSAPP}`} aria-label="WhatsApp us">
          WhatsApp
        </a>
      </div>
    </div>
  );
}
