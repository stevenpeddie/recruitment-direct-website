"use client";

import { useEffect } from "react";

// Short, quiet "click" when a visitor presses a button.
// The sound is generated in the browser with the Web Audio API, so there is no
// audio file to download and nothing plays until the visitor presses something.
const BUTTON_SELECTOR = [
  "button",
  ".rd-btn",
  ".rd-btn-gold",
  ".rd-btn-outline",
  ".btn-gold",
  ".btn-ai-cta",
  ".btn-saas",
  ".btn-primary",
  ".btn-secondary",
  ".standard-cta-btn",
  ".rd-contact-card-btn",
  ".cta-row a",
].join(",");

export default function ClickSound() {
  useEffect(() => {
    let ctx: AudioContext | null = null;

    const play = () => {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!ctx) ctx = new AC();
      if (ctx.state === "suspended") void ctx.resume();
      const now = ctx.currentTime;

      // A soft two-layer tap: a quick tonal "pop" plus a tiny click transient.
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(1250, now);
      osc.frequency.exponentialRampToValueAtTime(620, now + 0.08);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.07, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);

      const tick = ctx.createOscillator();
      const tickGain = ctx.createGain();
      tick.type = "triangle";
      tick.frequency.setValueAtTime(3200, now);
      tickGain.gain.setValueAtTime(0.03, now);
      tickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
      tick.connect(tickGain).connect(ctx.destination);
      tick.start(now);
      tick.stop(now + 0.025);
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const target = e.target as Element | null;
      if (!target?.closest?.(BUTTON_SELECTOR)) return;
      try { play(); } catch { /* audio not available: stay silent */ }
    };

    document.addEventListener("pointerdown", onDown, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", onDown);
      void ctx?.close();
    };
  }, []);

  return null;
}
