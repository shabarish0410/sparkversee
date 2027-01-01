"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import type { ReactNode, PointerEvent } from "react";

export default function MagneticLink({ href, className, children, target, rel }: {
  href: string;
  className: string;
  children: ReactNode;
  target?: string;
  rel?: string;
}) {
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 180, damping: 18, mass: 0.25 });
  const y = useSpring(rawY, { stiffness: 180, damping: 18, mass: 0.25 });

  const move = (event: PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType !== "mouse") return;
    const bounds = event.currentTarget.getBoundingClientRect();
    rawX.set(Math.max(-7, Math.min(7, (event.clientX - bounds.left - bounds.width / 2) * 0.16)));
    rawY.set(Math.max(-5, Math.min(5, (event.clientY - bounds.top - bounds.height / 2) * 0.16)));
  };

  const reset = () => { rawX.set(0); rawY.set(0); };

  return <motion.a href={href} className={className} target={target} rel={rel} onPointerMove={move} onPointerLeave={reset} style={{ x, y }}>{children}</motion.a>;
}
