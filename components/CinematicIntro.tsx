"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Sparkles } from "lucide-react";

const particles = Array.from({ length: 18 }, (_, index) => ({
  angle: `${index * 20}deg`,
  radius: `${82 + (index % 4) * 15}px`,
  exit: `${122 + (index % 4) * 18}px`,
  delay: `${0.45 + (index % 6) * 0.07}s`,
  size: `${index % 5 === 0 ? 5 : 3}px`,
}));

export default function CinematicIntro() {
  const [complete, setComplete] = useState(false);

  useEffect(() => {
    setComplete(false);
    const timer = window.setTimeout(() => setComplete(true), 3400);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AnimatePresence>
      {!complete && (
        <motion.div className="cinematic-intro" role="status" aria-label="SPARKVERSE opening sequence" exit={{ opacity: 0, transition: { duration: 0.72, ease: [0.65, 0, 0.35, 1] } }}>
          <div className="intro-vignette" aria-hidden="true" />
          <div className="intro-grid" aria-hidden="true" />
          <div className="intro-center" aria-hidden="true">
            <div className="intro-energy-core" />
            <div className="intro-energy-ring intro-ring-a" />
            <div className="intro-energy-ring intro-ring-b" />
            <div className="intro-energy-ring intro-ring-c" />
            <div className="intro-particle-field">
              {particles.map((particle, index) => (
                <span key={index} style={{ "--angle": particle.angle, "--radius": particle.radius, "--exit": particle.exit, "--delay": particle.delay, "--size": particle.size } as CSSProperties} />
              ))}
            </div>
            <div className="intro-cube intro-cube-back"><i /><i /><i /><i /><i /><i /></div>
            <div className="intro-cube intro-cube-front"><i /><i /><i /><i /><i /><i /></div>
            <div className="intro-wordmark"><span className="intro-mark"><Sparkles size={22} strokeWidth={1.7} /></span><span>SPARK<span>VERSE</span></span><i>.</i></div>
            <motion.p className="intro-tagline" style={{ x: "-50%" }} initial={{ opacity: 0, y: 8, filter: "blur(8px)" }} animate={{ opacity: 1, y: 0, filter: "blur(0px)" }} transition={{ delay: 2.1, duration: 0.85 }}>
              DRIVEN BY STUDENTS. DEFINED BY INNOVATION.
            </motion.p>
            <span className="intro-coordinate intro-coordinate-left">SIC / 01</span>
            <span className="intro-coordinate intro-coordinate-right">A STUDENT-LED MOVEMENT</span>
            <div className="intro-expanding-ring" />
          </div>
          <button className="intro-skip" type="button" onClick={() => setComplete(true)}>Skip intro <span>↗</span></button>
          <div className="intro-progress" aria-hidden="true"><span /></div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
