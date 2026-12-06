"use client";

import { useEffect, useRef } from "react";

// Animated figures band for the homepage. Numbers count up the first time the
// band scrolls into view (requestAnimationFrame, no library). Visitors who
// prefer reduced motion see the final figures straight away.
const STATS: { value: number; suffix: string; label: string; fixed?: boolean }[] = [
  { value: 20, suffix: "+", label: "Years Supplying UK Employers" },
  { value: 350, suffix: "+", label: "Towns and Cities Covered" },
  { value: 10, suffix: "", label: "Specialist Sectors" },
  { value: 24, suffix: "/7", label: "Online Staff Ordering", fixed: true },
];

const BADGES = [
  "Constructionline Gold",
  "REC Corporate Member",
  "ISO 9001:2015 Certified",
  "Cyber Essentials Certified",
  "Framework-Approved Supplier",
  "Established 2006",
];

export default function StatsBand() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const nums = Array.from(root.querySelectorAll<HTMLElement>("[data-count]"));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !("IntersectionObserver" in window)) {
      nums.forEach((n) => (n.textContent = n.dataset.count ?? ""));
      return;
    }
    nums.forEach((n) => (n.textContent = "0"));

    const run = () => {
      const start = performance.now();
      const duration = 1800;
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = t === 1 ? 1 : 1 - Math.pow(2, -10 * t);
        nums.forEach((n) => {
          const target = Number(n.dataset.count);
          n.textContent = String(Math.round(target * eased));
        });
        if (t < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      root.classList.add("is-live");
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          run();
        }
      },
      { threshold: 0.35 }
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={ref} className="rd-stats" aria-label="Recruitment Direct in numbers">
      <div className="rd-stats-grid">
        {STATS.map((s) => (
          <div key={s.label} className="rd-stat">
            <div className="rd-stat-value">
              {s.fixed ? <span>{s.value}</span> : <span data-count={s.value}>{s.value}</span>}
              <span className="rd-stat-suffix">{s.suffix}</span>
            </div>
            <div className="rd-stat-label">{s.label}</div>
          </div>
        ))}
      </div>
      <div className="rd-marquee" aria-hidden="true">
        <div className="rd-marquee-track">
          {[...BADGES, ...BADGES].map((b, i) => (
            <span key={i} className="rd-marquee-item">{b}</span>
          ))}
        </div>
      </div>
      <p className="sr-only">{BADGES.join(", ")}</p>
    </section>
  );
}
