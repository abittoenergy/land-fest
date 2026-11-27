import { useEffect, useState } from "react";

// Day 1 of the Fest, Port Harcourt time (WAT, UTC+1). Day 2 ends at end of 17 Dec.
const START = new Date("2026-12-16T00:00:00+01:00").getTime();
const END = new Date("2026-12-18T00:00:00+01:00").getTime();

const pad = (n: number) => String(n).padStart(2, "0");

export function Countdown() {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  if (now >= END) {
    return (
      <div className="count-wrap">
        <p>Thanks for being part of it</p>
        <div className="live">See you next Fest</div>
      </div>
    );
  }
  if (now >= START) {
    return (
      <div className="count-wrap">
        <p>The Fest is on</p>
        <div className="live">Happening now · Opal Event Center</div>
      </div>
    );
  }

  const diff = START - now;
  const d = Math.floor(diff / 86_400_000);
  const h = Math.floor((diff / 3_600_000) % 24);
  const m = Math.floor((diff / 60_000) % 60);
  const s = Math.floor((diff / 1000) % 60);

  const cells: [string, string][] = [
    [String(d), "Days"],
    [pad(h), "Hours"],
    [pad(m), "Minutes"],
    [pad(s), "Seconds"],
  ];

  return (
    <div className="count-wrap">
      <p>Doors open 16th December 2026</p>
      <div className="count" role="timer" aria-label={`${d} days ${h} hours until the Fest`}>
        {cells.map(([n, label]) => (
          <div className="count__cell" key={label}>
            {/* keyed on the value so each change replays the CSS "tick" roll-in */}
            <span className="count__num" key={n}>
              {n}
            </span>
            <span className="count__lab">{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
