"use client";

import { useEffect, useRef, useState } from "react";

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
  /** Visible label. */
  label?: string;
  className?: string;
};

export function CopyButton({ text, what, label = "Copy", className = "text-btn" }: Props) {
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

  return (
    <>
      <button
        type="button"
        onClick={copy}
        aria-label={label === "Copy" ? `Copy ${what}` : undefined}
        className={`shrink-0 ${className}`}
      >
        {outcome ?? label}
      </button>
      <span role="status" className="sr-only">
        {result === "copied" && `Copied ${what}`}
        {result === "failed" && `Couldn't copy ${what}. Select the text and copy it yourself.`}
      </span>
    </>
  );
}
