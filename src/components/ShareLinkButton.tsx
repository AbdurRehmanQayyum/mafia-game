"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";

const CONFIRMATION_MS = 2000;

type ShareLinkButtonProps = Readonly<{ code: string; appearance: "chip" | "button" }>;

export function ShareLinkButton({ code, appearance }: ShareLinkButtonProps) {
  const [copied, setCopied] = useState(false);

  async function copyLink() {
    const link = `${window.location.origin}/room?room=${code}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      window.setTimeout(() => setCopied(false), CONFIRMATION_MS);
    } catch {
      // The Clipboard API needs a secure context, which a LAN address is not.
      window.prompt("Copy this link", link);
    }
  }

  const Icon = copied ? Check : Copy;

  if (appearance === "button") {
    return (
      <Button variant="secondary" onClick={copyLink}>
        <Icon aria-hidden className="size-4" />
        {copied ? "Link copied" : "Copy share link"}
      </Button>
    );
  }

  return (
    <button
      type="button"
      onClick={copyLink}
      aria-label={`Copy share link for room ${code}`}
      className="flex min-h-11 items-center gap-2 rounded-full border border-line bg-panel px-4 font-mono font-semibold tracking-widest transition hover:bg-white/10"
    >
      {code}
      <Icon aria-hidden className="size-4 text-muted" />
    </button>
  );
}
