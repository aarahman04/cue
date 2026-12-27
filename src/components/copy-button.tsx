"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./icons";

async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // navigator.clipboard is missing on plain http, for example a phone on the local network.
    const active = document.activeElement as HTMLElement | null;
    const area = document.createElement("textarea");
    area.value = text;
    area.style.cssText = "position:fixed;top:0;opacity:0";
    document.body.append(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    active?.focus({ preventScroll: true });
    return copied;
  }
}

type Props = {
  text: string;
  /** What is being copied, such as "title 2". */
  what: string;
  /** Visible label. Without one, the button shows only its icon. */
  label?: string;
  className?: string;
};

export function CopyButton({ text, what, label, className = "" }: Props) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    const copied = await copyText(text);
    clearTimeout(timer.current);
    setResult(copied ? "copied" : "failed");
    timer.current = setTimeout(() => setResult(null), 2_000);
  }

  const outcome = result === "copied" ? "Copied" : result === "failed" ? "Copy failed" : null;
  const colour = result === "copied" ? "text-good" : result === "failed" ? "text-bad" : "";

  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={label ? undefined : `Copy ${what}`}
        title={label ? undefined : `Copy ${what}`}
        className={`btn ${label ? "" : "btn-quiet w-11 shrink-0 px-0"} ${className} ${
          className.includes("btn-primary") ? "" : colour
        }`}
      >
        <Icon name={result === "copied" ? "check" : "copy"} />
        {label && <span>{outcome ?? label}</span>}
      </button>
      <span role="status" className="sr-only">
        {result === "copied" && `Copied ${what}`}
        {result === "failed" && `Couldn't copy ${what}. Select the text and copy it yourself.`}
      </span>
    </>
  );
}
