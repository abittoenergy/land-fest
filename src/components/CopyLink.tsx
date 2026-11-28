import { useState } from "react";
import { Copy } from "./icons";

type Props = { url: string; label: string };

export function CopyLink({ url, label }: Props) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const el = document.createElement("textarea");
      el.value = url;
      el.setAttribute("readonly", "");
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      el.remove();
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="copy">
      <div className="copy__text">
        <small>{label}</small>
        <code>{url.replace(/^https:\/\//, "")}</code>
      </div>
      <button type="button" className="btn btn--ghost copy__btn" onClick={copy}>
        <Copy />
        {copied ? "Copied" : "Copy"}
      </button>
    </div>
  );
}
