"use client";

import React, { useState } from "react";
import Link from "next/link";
import type { SiteThemeConfig } from "@/lib/cms";

interface SnowFlakeSpec {
  left: string;
  size: number;
  duration: number;
  delay: number;
  kind: "flake" | "alt" | "gold";
  glyph: string;
}

const SNOWFLAKES: SnowFlakeSpec[] = [
  { left: "2%", size: 18, duration: 9.5, delay: -1.2, kind: "flake", glyph: "❄" },
  { left: "6%", size: 13, duration: 12.5, delay: -6.4, kind: "alt", glyph: "❅" },
  { left: "10%", size: 22, duration: 10.5, delay: -3.1, kind: "flake", glyph: "❆" },
  { left: "14%", size: 12, duration: 14.0, delay: -8.5, kind: "gold", glyph: "✦" },
  { left: "18%", size: 19, duration: 11.2, delay: -2.0, kind: "alt", glyph: "❄" },
  { left: "23%", size: 15, duration: 13.4, delay: -7.2, kind: "flake", glyph: "❅" },
  { left: "27%", size: 24, duration: 9.8, delay: -4.7, kind: "flake", glyph: "❄" },
  { left: "32%", size: 14, duration: 15.0, delay: -10.1, kind: "alt", glyph: "❆" },
  { left: "36%", size: 20, duration: 10.8, delay: -1.8, kind: "flake", glyph: "❄" },
  { left: "41%", size: 13, duration: 12.2, delay: -5.9, kind: "gold", glyph: "✦" },
  { left: "45%", size: 22, duration: 11.6, delay: -3.6, kind: "alt", glyph: "❅" },
  { left: "50%", size: 16, duration: 13.8, delay: -9.0, kind: "flake", glyph: "❄" },
  { left: "54%", size: 25, duration: 9.4, delay: -2.4, kind: "flake", glyph: "❆" },
  { left: "59%", size: 14, duration: 14.4, delay: -6.8, kind: "alt", glyph: "❄" },
  { left: "63%", size: 19, duration: 10.9, delay: -4.1, kind: "flake", glyph: "❅" },
  { left: "68%", size: 13, duration: 13.0, delay: -7.7, kind: "gold", glyph: "✦" },
  { left: "72%", size: 21, duration: 11.5, delay: -1.5, kind: "alt", glyph: "❄" },
  { left: "77%", size: 15, duration: 14.8, delay: -10.6, kind: "flake", glyph: "❆" },
  { left: "81%", size: 23, duration: 10.2, delay: -3.3, kind: "flake", glyph: "❄" },
  { left: "86%", size: 14, duration: 12.8, delay: -6.1, kind: "alt", glyph: "❅" },
  { left: "90%", size: 20, duration: 11.0, delay: -2.7, kind: "flake", glyph: "❄" },
  { left: "94%", size: 13, duration: 13.6, delay: -8.2, kind: "gold", glyph: "✦" },
  { left: "97%", size: 17, duration: 10.4, delay: -5.0, kind: "alt", glyph: "❆" },
  // Extra faster mid-layer flakes for richer depth
  { left: "8%", size: 16, duration: 8.4, delay: -4.4, kind: "alt", glyph: "❄" },
  { left: "29%", size: 17, duration: 8.9, delay: -6.9, kind: "flake", glyph: "❅" },
  { left: "48%", size: 15, duration: 8.2, delay: -1.1, kind: "alt", glyph: "❄" },
  { left: "66%", size: 18, duration: 8.7, delay: -5.3, kind: "flake", glyph: "❆" },
  { left: "84%", size: 16, duration: 8.5, delay: -7.9, kind: "alt", glyph: "❄" },
];

const FLURRY_EXTRA: SnowFlakeSpec[] = [
  { left: "12%", size: 21, duration: 7.2, delay: -0.5, kind: "flake", glyph: "❄" },
  { left: "21%", size: 18, duration: 6.8, delay: -2.1, kind: "alt", glyph: "❅" },
  { left: "38%", size: 22, duration: 7.5, delay: -3.7, kind: "gold", glyph: "✦" },
  { left: "56%", size: 20, duration: 6.9, delay: -1.4, kind: "flake", glyph: "❆" },
  { left: "74%", size: 23, duration: 7.4, delay: -4.2, kind: "alt", glyph: "❄" },
  { left: "89%", size: 19, duration: 7.0, delay: -2.9, kind: "gold", glyph: "✦" },
];

const LIGHT_COLORS = ["bulb-red", "bulb-gold", "bulb-green", "bulb-ice"];

function CornerHollyOrnament({ className }: { className: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M0 0 C32 8 54 24 68 54 C42 46 22 28 0 26 Z"
        fill="#14532d"
        opacity="0.88"
      />
      <path
        d="M0 16 C28 18 44 38 48 68 C26 56 12 42 0 42 Z"
        fill="#166534"
        opacity="0.8"
      />
      <path
        d="M14 0 C44 2 70 16 86 34 C60 28 38 14 14 12 Z"
        fill="#0b3b24"
        opacity="0.82"
      />
      <circle cx="24" cy="24" r="6" fill="#dc2626" />
      <circle cx="35" cy="18" r="5" fill="#b91c1c" />
      <circle cx="19" cy="36" r="5" fill="#ef4444" />
      <circle cx="22.5" cy="22.5" r="1.6" fill="#fecaca" />
      <circle cx="52" cy="26" r="2.2" fill="#fbbf24" />
      <circle cx="38" cy="44" r="2" fill="#fde68a" />
    </svg>
  );
}

export function ChristmasThemeEffects({ config }: { config: SiteThemeConfig }) {
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [snowOn, setSnowOn] = useState(config.snowfall);
  const [flurryBoost, setFlurryBoost] = useState(false);

  if (config.theme !== "christmas") return null;

  const activeFlakes = flurryBoost ? [...SNOWFLAKES, ...FLURRY_EXTRA] : SNOWFLAKES;

  return (
    <>
      <div className="gam-xmas-candy-strip" aria-hidden="true" />

      {config.bannerEnabled && !bannerDismissed && (
        <aside className="gam-xmas-banner" aria-label="Christmas holiday greeting">
          <div className="gam-xmas-banner-inner">
            <span className="gam-xmas-banner-badge">&#10052; Merry Christmas</span>
            <span className="gam-xmas-banner-text">{config.bannerText}</span>
            <Link href="/get-a-free-quote/" className="gam-xmas-banner-cta">
              Book Holiday Move &rarr;
            </Link>
          </div>
          <button
            type="button"
            className="gam-xmas-banner-close"
            onClick={() => setBannerDismissed(true)}
            aria-label="Dismiss holiday banner"
          >
            &times;
          </button>
        </aside>
      )}

      {config.lightsGarland && (
        <div className="gam-xmas-garland" aria-hidden="true">
          <svg
            className="gam-xmas-garland-svg"
            viewBox="0 0 1200 30"
            preserveAspectRatio="none"
          >
            <path
              d="M0,4 Q150,24 300,6 T600,6 T900,6 T1200,4"
              fill="none"
              stroke="#14532d"
              strokeWidth="2.5"
              strokeOpacity="0.65"
            />
          </svg>
          <div className="gam-xmas-lights-track">
            {Array.from({ length: 24 }, (_, idx) => (
              <div key={idx} className="gam-xmas-ornament">
                <span className="gam-xmas-wire" />
                <span
                  className={`gam-xmas-bulb ${LIGHT_COLORS[idx % LIGHT_COLORS.length]} ${
                    idx % 3 === 1 ? "is-bauble" : ""
                  }`}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      <CornerHollyOrnament className="gam-xmas-corner-left" />
      <CornerHollyOrnament className="gam-xmas-corner-right" />

      {config.snowfall && snowOn && (
        <div
          className={`gam-xmas-snow-layer${flurryBoost ? " is-flurry" : ""}`}
          aria-hidden="true"
        >
          {activeFlakes.map((flake, idx) => (
            <span
              key={idx}
              className={`gam-xmas-flake${
                flake.kind === "alt"
                  ? " is-alt"
                  : flake.kind === "gold"
                  ? " is-gold"
                  : ""
              }`}
              style={{
                left: flake.left,
                fontSize: `${flake.size}px`,
                animationDuration: `${flurryBoost ? Math.max(4.5, flake.duration * 0.65) : flake.duration}s`,
                animationDelay: `${flake.delay}s`,
              }}
            >
              {flake.glyph}
            </span>
          ))}
        </div>
      )}

      {config.snowfall && (
        <button
          type="button"
          className="gam-xmas-floating-pill"
          onClick={() => {
            if (!snowOn) {
              setSnowOn(true);
              setFlurryBoost(false);
            } else if (!flurryBoost) {
              setFlurryBoost(true);
            } else {
              setFlurryBoost(false);
              setSnowOn(false);
            }
          }}
          title="Cycle snowfall: Normal / Winter Flurry / Pause Snow"
        >
          <span className="gam-xmas-floating-pill-dot" aria-hidden="true" />
          <span>
            {!snowOn ? "❄ Snow Off" : flurryBoost ? "❄ Winter Flurry" : "❄ Snowing"}
          </span>
        </button>
      )}
    </>
  );
}
