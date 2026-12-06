"use client";

import { useEffect, useState } from "react";

// Hero line that flicks through the sectors we supply, one word at a time.
const SECTORS = [
  "Construction",
  "Engineering",
  "Healthcare",
  "Logistics",
  "Facilities",
  "Hospitality",
  "Education",
  "Office",
  "Renewables",
  "IT",
];

export default function SectorTicker() {
  const [i, setI] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % SECTORS.length), 1500);
    return () => window.clearInterval(id);
  }, []);

  return (
    <p className="rd-ticker" aria-label="Supplying staff across construction, engineering, healthcare, logistics, facilities, hospitality, education, office, renewables and IT">
      <span aria-hidden="true">Supplying</span>{" "}
      <span className="rd-ticker-window" aria-hidden="true">
        <span key={i} className="rd-ticker-word">{SECTORS[i]}</span>
      </span>{" "}
      <span aria-hidden="true">Staff Across the UK</span>
    </p>
  );
}
