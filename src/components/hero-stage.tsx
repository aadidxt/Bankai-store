"use client";

import { useRef } from "react";

/** The hero product leans gently toward the pointer. Mouse only; touch and reduced motion get a still picture. */
export function HeroStage({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div
      className="mx-auto aspect-square w-full max-w-[640px] [perspective:1100px]"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const r = e.currentTarget.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        ref.current.style.transform = `rotateY(${x * 12}deg) rotateX(${y * -9}deg)`;
      }}
      onPointerLeave={() => {
        if (ref.current) ref.current.style.transform = "";
      }}
    >
      <div ref={ref} className="relative size-full transition-transform duration-300 ease-out">{children}</div>
    </div>
  );
}

/** Accent disc cut by a single stroke: the blade crosses, then the halves slide apart. */
export function SlicedDisc() {
  return (
    <svg viewBox="0 0 400 400" className="absolute inset-0 size-full overflow-visible text-acid" aria-hidden>
      <defs>
        <clipPath id="disc-a"><path d="M-40 330 L440 90 L440 -60 L-60 -60 Z" /></clipPath>
        <clipPath id="disc-b"><path d="M-40 330 L440 90 L440 460 L-60 460 Z" /></clipPath>
      </defs>
      <g className="animate-cut-a"><circle cx="200" cy="200" r="172" fill="currentColor" clipPath="url(#disc-a)" /></g>
      <g className="animate-cut-b"><circle cx="200" cy="200" r="172" fill="currentColor" clipPath="url(#disc-b)" /></g>
      <path d="M-30 325 L430 95" pathLength="1" strokeDasharray="1" className="animate-slash text-bone" stroke="currentColor" strokeWidth="2.500" />
    </svg>
  );
}
