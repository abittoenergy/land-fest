import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import type { Role } from "../config";
import { Copy, Download, Search, Trash, WhatsApp } from "../components/icons";
import { adminFetch, setAdminToken } from "./session";

type Row = {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string;
  note: string;
  createdAt: string;
};

type Stats = { total: number; consultants: number; buyers: number };

type Filter = "all" | Role;
type Gate = "checking" | "login" | "ready";

const DATE = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Lagos",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

function waLink(phone: string) {
  let d = phone.replace(/\D/g, "");
  if (d.startsWith("0") && d.length === 11) d = `234${d.slice(1)}`;
  if (d.startsWith("2340")) d = `234${d.slice(4)}`;
  return `https://wa.me/${d}`;
}

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
  } catch {
    const el = document.createElement("textarea");
    el.value = value;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    document.execCommand("copy");
    el.remove();
  }
}

function csv(rows: Row[]) {
  const esc = (value: string) => `"${value.replaceAll('"', '""')}"`;
  const head = ["Name", "Role", "Email", "Phone", "Note", "Registered"];
  const lines = [
    head.join(","),
    ...rows.map((row) =>
      [row.name, row.role, row.email, row.phone, row.note, DATE.format(new Date(row.createdAt))].map(esc).join(","),
    ),
  ];
  return lines.join("\n");
}

export function Admin() {
  const [gate, setGate] = useState<Gate>("checking");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [stats, setStats] = useState<Stats>({ total: 0, consultants: 0, buyers: 0 });
  const [rows, setRows] = useState<Row[]>([]);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState("");
  const [pending, setPending] = useState("");
  const sessionTick = useRef(0);

  useEffect(() => {
    const prev = document.title;
    document.title = "Admin — PH Land Fest";
    let robots = document.querySelector('meta[name="robots"]');
    const created = !robots;
    if (!robots) {
      robots = document.createElement("meta");
      robots.setAttribute("name", "robots");
      document.head.appendChild(robots);
    }
    robots.setAttribute("content", "noindex, nofollow");
    return () => {
      document.title = prev;
      if (created) robots?.remove();
    };
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => setDebounced(query), 250);
    return () => window.clearTimeout(t);
  }, [query]);

  useEffect(() => {
    const tick = ++sessionTick.current;
    adminFetch("/api/admin/session")
      .then((res) => {
        if (tick !== sessionTick.current) return;
        setGate(res.ok ? "ready" : "login");
      })
      .catch(() => {
        if (tick !== sessionTick.current) return;
        setGate("login");
      });
  }, []);

  useEffect(() => {
    if (gate !== "ready") return;
    const ctrl = new AbortController();
    setLoading(true);
    setLoadError("");
    const params = new URLSearchParams({ role: filter, q: debounced });
    adminFetch(`/api/admin/registrations?${params}`, { signal: ctrl.signal })
      .then(async (res) => {
        if (res.status === 401) {
          setAdminToken("");
          setGate("login");
          return;
        }
        const data = (await res.json()) as { error?: string; stats?: Stats; rows?: Row[] };
        if (!res.ok) {
          setLoadError(data.error || "Could not load registrations.");
          return;
        }
        setStats(data.stats ?? { total: 0, consultants: 0, buyers: 0 });
        setRows(data.rows ?? []);
      })
      .catch((err: unknown) => {
        if ((err as { name?: string }).name === "AbortError") return;
        setLoadError("Could not load registrations.");
      })
      .finally(() => {
        if (!ctrl.signal.aborted) setLoading(false);
      });
    return () => ctrl.abort();
  }, [gate, filter, debounced]);

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setLoginError("");
    try {
      const res = await adminFetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; token?: string };
      if (!res.ok) {
        setLoginError(data.error || "Could not sign in.");
        return;
      }
      sessionTick.current += 1;
      setAdminToken(data.token ?? "");
      setPassword("");
      setGate("ready");
    } catch {
      setLoginError("Could not sign in. Check your connection.");
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    sessionTick.current += 1;
    await adminFetch("/api/admin/logout", { method: "POST" });
    setAdminToken("");
    setRows([]);
    setGate("login");
  };

  const markCopied = (key: string) => {
    setCopied(key);
    window.setTimeout(() => setCopied(""), 1400);
  };

  const exportCsv = () => {
    const blob = new Blob([csv(rows)], { type: "text/csv;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = `phlandfest-${filter}-registrations.csv`;
    a.click();
    URL.revokeObjectURL(href);
  };

  const remove = async (row: Row) => {
    if (pending !== row.id) {
      setPending(row.id);
      return;
    }
    const res = await adminFetch("/api/admin/registrations", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: row.id, role: row.role }),
    });
    if (res.status === 401) {
      setAdminToken("");
      setGate("login");
      return;
    }
    if (!res.ok) {
      setLoadError("Could not remove that registration.");
      setPending("");
      return;
    }
    setPending("");
    setRows((cur) => cur.filter((item) => item.id !== row.id));
    setStats((cur) => {
      const consultants = row.role === "consultant" ? Math.max(0, cur.consultants - 1) : cur.consultants;
      const buyers = row.role === "buyer" ? Math.max(0, cur.buyers - 1) : cur.buyers;
      return { consultants, buyers, total: consultants + buyers };
    });
  };

  const showing = useMemo(() => rows.length, [rows]);

  if (gate === "checking") {
    return (
      <div className="admin-login">
        <p className="admin-muted">Loading…</p>
      </div>
    );
  }

  if (gate === "login") {
    return (
      <div className="admin-login">
        <form className="form admin-login__card" onSubmit={signIn}>
          <img src="/img/landfest-logo.png" alt="" width="36" height="52" />
          <h1 className="display">Admin</h1>
          <p>Team only. Enter the password to see who has registered as a consultant or buyer.</p>
          <div className="field">
            <label htmlFor="admin-pass">Password</label>
            <input
              id="admin-pass"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoFocus
            />
          </div>
          {loginError && <p className="form__fail">{loginError}</p>}
          <button className="btn btn--accent btn--block" type="submit" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="admin">
      <header className="admin-bar">
        <a className="admin-brand" href="/admin">
          <img src="/img/landfest-logo-white.png" alt="" width="22" height="32" />
          <span>
            PH Land Fest
            <small>Admin</small>
          </span>
        </a>
        <div className="admin-bar__actions">
          <a className="btn btn--ghost btn--sm" href="/">
            View site
          </a>
          <button className="btn btn--ghost btn--sm" type="button" onClick={signOut}>
            Log out
          </button>
        </div>
      </header>

      <div className="container admin-body">
        <div className="admin-head">
          <div>
            <span className="eyebrow">Registrations</span>
            <h1 className="display">Who's coming</h1>
          </div>
        </div>

        <div className="admin-stats">
          <article>
            <small>Total</small>
            <strong className="display">{stats.total}</strong>
          </article>
          <article>
            <small>Consultants</small>
            <strong className="display">{stats.consultants}</strong>
          </article>
          <article>
            <small>Buyers</small>
            <strong className="display">{stats.buyers}</strong>
          </article>
        </div>

        <div className="admin-toolbar">
          <label className="admin-search">
            <Search />
            <span className="sr-only">Search</span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, email or phone"
            />
          </label>
          <div className="admin-seg" role="tablist" aria-label="Filter by role">
            {(
              [
                ["all", "All"],
                ["consultant", "Consultants"],
                ["buyer", "Buyers"],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={filter === id}
                className={filter === id ? "is-on" : undefined}
                onClick={() => setFilter(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <button className="btn btn--ghost btn--sm" type="button" onClick={exportCsv} disabled={!rows.length}>
            <Download /> Export CSV
          </button>
        </div>

        {loadError && <p className="admin-banner">{loadError}</p>}

        <p className="admin-count">
          {loading ? "Loading…" : `Showing ${showing} ${showing === 1 ? "person" : "people"}`}
        </p>

        {!loading && !rows.length ? (
          <div className="admin-empty">
            <h2 className="display">Nobody here yet</h2>
            <p>
              {debounced
                ? "No one matches that search."
                : filter === "consultant"
                  ? "No consultants yet."
                  : filter === "buyer"
                    ? "No buyers yet."
                    : "Registrations will show up here as people submit the form."}
            </p>
          </div>
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Note</th>
                  <th>Registered</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={`${row.role}-${row.id}`}>
                    <td data-label="Name">
                      <strong>{row.name}</strong>
                    </td>
                    <td data-label="Role">
                      <span className={`admin-pill admin-pill--${row.role}`}>{row.role}</span>
                    </td>
                    <td data-label="Email">
                      <div className="admin-cell">
                        <a href={`mailto:${row.email}`}>{row.email}</a>
                        <button
                          type="button"
                          className="admin-ico"
                          onClick={() => {
                            copyText(row.email);
                            markCopied(`${row.id}-email`);
                          }}
                          aria-label={`Copy ${row.email}`}
                        >
                          <Copy />
                          {copied === `${row.id}-email` ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </td>
                    <td data-label="Phone">
                      <div className="admin-cell">
                        <a href={`tel:${row.phone}`}>{row.phone}</a>
                        <button
                          type="button"
                          className="admin-ico"
                          onClick={() => {
                            copyText(row.phone);
                            markCopied(`${row.id}-phone`);
                          }}
                          aria-label={`Copy ${row.phone}`}
                        >
                          <Copy />
                          {copied === `${row.id}-phone` ? "Copied" : "Copy"}
                        </button>
                      </div>
                    </td>
                    <td data-label="Note">{row.note || "—"}</td>
                    <td data-label="Registered">{DATE.format(new Date(row.createdAt))}</td>
                    <td className="admin-actions" data-label="Actions">
                      <a className="btn btn--ghost btn--sm" href={waLink(row.phone)} target="_blank" rel="noreferrer">
                        <WhatsApp /> Chat
                      </a>
                      <button
                        type="button"
                        className={`btn btn--sm ${pending === row.id ? "btn--danger" : "btn--ghost"}`}
                        onClick={() => remove(row)}
                        onBlur={() => setPending("")}
                      >
                        <Trash /> {pending === row.id ? "Confirm" : "Remove"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
