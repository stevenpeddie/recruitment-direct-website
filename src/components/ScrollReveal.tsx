"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

// Lightweight scroll animation for the whole site.
// - No animation library: one IntersectionObserver plus CSS transforms/opacity,
//   which run on the GPU and do not trigger layout.
// - Only elements below the fold are hidden, so nothing visible on first paint
//   ever flickers and page-speed scores are unaffected.
// - Respects the visitor's "reduce motion" setting.
const SELECTOR = [
  "main h2",
  ".standard-card",
  ".rd-sector-link",
  ".rd-card",
  ".process-flow > div",
  ".rd-contact-card",
  ".served-card",
  ".role-group",
  ".card-hover",
  ".rd-premium-card",
  ".compliance-list li",
  ".process-list li",
  "details",
].join(",");

export default function ScrollReveal() {
  const pathname = usePathname();

  useEffect(() => {
    if (typeof window === "undefined" || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            el.classList.add("rd-revealed");
            observer.unobserve(el);
            // Hand the element back to its normal styles (hover effects etc.)
            // once the entrance has finished.
            window.setTimeout(() => {
              el.classList.remove("rd-reveal", "rd-revealed");
            }, 1300);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );

    const prepare = () => {
      const fold = window.innerHeight;
      const nodes = document.querySelectorAll<HTMLElement>(SELECTOR);
      const siblingCount = new Map<Element, number>();
      nodes.forEach((el) => {
        if (el.dataset.rdReveal) return;
        el.dataset.rdReveal = "1";
        // Leave anything already animated by its own page code alone.
        const inline = el.getAttribute("style") || "";
        if (/opacity|transform/.test(inline)) return;
        if (el.closest("nav, header.site-header, .rd-floating, [role='dialog']")) return;
        if (el.getBoundingClientRect().top < fold) return;

        const parent = el.parentElement;
        const index = parent ? siblingCount.get(parent) ?? 0 : 0;
        if (parent) siblingCount.set(parent, index + 1);
        el.style.setProperty("--rd-delay", `${Math.min(index, 5) * 80}ms`);
        el.classList.add("rd-reveal");
        observer.observe(el);
      });
    };

    // Run after the page has painted, then once more for late content.
    const t1 = window.setTimeout(prepare, 50);
    const t2 = window.setTimeout(prepare, 1200);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      observer.disconnect();
    };
  }, [pathname]);

  return null;
}
