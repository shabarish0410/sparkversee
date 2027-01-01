"use client";

import dynamic from "next/dynamic";

const HeroCanvasScene = dynamic(() => import("./HeroCanvas"), {
  ssr: false,
  loading: () => (
    <div className="hero-canvas-stage" aria-hidden="true">
      <img
        src="/sparkverse-logo.png"
        alt="SPARKVERSE infinity flame logo"
        width={1600}
        height={875}
        className="hero-brand-preload"
      />
    </div>
  ),
});

export default function HeroCanvasLoader() {
  return (
    <div className="hero-canvas-loader">
      <HeroCanvasScene />
    </div>
  );
}
