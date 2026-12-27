"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { Product } from "@/lib/types";
import { ChevronIcon, CloseIcon } from "./icons";
import { ProductMedia } from "./product-media";

type Shot = { key: string; index?: number; view: "front" | "back" | "detail" };

/** Photo grid on desktop, swipeable strip with a counter on phones, and a full-screen zoom on both. */
export function Gallery({ product, brand }: { product: Product; brand: string }) {
  const shots: Shot[] = product.images.length
    ? product.images.map((_, i) => ({ key: `img-${i}`, index: i, view: "front" }))
    : (["front", "back", "detail"] as const).map((v) => ({ key: v, view: v }));
  const dialog = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(0);
  const [slide, setSlide] = useState(0);
  const [origin, setOrigin] = useState<string | null>(null); // set = zoomed in, at that point

  useLayoutEffect(() => {
    const d = dialog.current;
    return () => d?.close();
  }, []);

  const go = (step: number) => {
    setOrigin(null);
    setActive((i) => (i + step + shots.length) % shots.length);
  };
  const pointAt = (e: React.PointerEvent | React.MouseEvent) => {
    const r = e.currentTarget.getBoundingClientRect();
    return `${((e.clientX - r.left) / r.width) * 100}% ${((e.clientY - r.top) / r.height) * 100}%`;
  };

  return (
    <div className="relative">
      <div
        className="no-bar -mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4 md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0"
        onScroll={(e) => {
          const el = e.currentTarget;
          setSlide(Math.round((el.scrollLeft / Math.max(1, el.scrollWidth - el.clientWidth)) * (shots.length - 1)));
        }}
      >
        {shots.map((s, i) => (
          <button
            key={s.key}
            type="button"
            onClick={() => {
              setActive(i);
              setOrigin(null);
              dialog.current?.showModal();
            }}
            className={`studio relative aspect-[4/5] w-[88%] shrink-0 cursor-zoom-in snap-center overflow-hidden rounded-lg bg-tile md:w-auto ${i === 0 ? "md:col-span-2" : ""} ${shots.length === 1 ? "max-md:w-full" : ""}`}
            aria-label={`Zoom photo ${i + 1} of ${shots.length}`}
          >
            <ProductMedia product={product} brand={brand} view={s.view} index={s.index} eager={i === 0} sizes={i === 0 ? "(min-width: 1024px) 55vw, 90vw" : "(min-width: 1024px) 28vw, 90vw"} />
          </button>
        ))}
      </div>
      {shots.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5 md:hidden" aria-hidden>
          {shots.map((s, i) => <span key={s.key} className={`h-1 rounded-full transition-all ${i === slide ? "w-6 bg-bone" : "w-3 bg-line"}`} />)}
        </div>
      )}

      <dialog
        ref={dialog}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-ink p-0 text-bone backdrop:bg-ink"
        aria-label={`${product.name} photos`}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
      >
        <div
          className={`studio relative size-full overflow-hidden bg-tile ${origin ? "cursor-zoom-out" : "cursor-zoom-in"}`}
          onClick={(e) => setOrigin(origin ? null : pointAt(e))}
          onPointerMove={(e) => origin && setOrigin(pointAt(e))}
          style={{ touchAction: origin ? "none" : undefined }}
        >
          <div className="relative size-full transition-transform duration-300 [&_img]:object-contain!" style={{ transform: origin ? "scale(2.4)" : undefined, transformOrigin: origin ?? "center" }}>
            <ProductMedia product={product} brand={brand} view={shots[active].view} index={shots[active].index} sizes="100vw" />
          </div>
        </div>
        <button type="button" onClick={() => dialog.current?.close()} className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-ink text-bone" aria-label="Close photos"><CloseIcon /></button>
        {shots.length > 1 && (
          <div className="absolute bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-ink p-1 text-sm">
            <button type="button" onClick={() => go(-1)} className="grid size-10 place-items-center rounded-full hover:bg-panel" aria-label="Previous photo"><ChevronIcon className="size-4 rotate-90" /></button>
            <span className="min-w-12 text-center tabular-nums" aria-live="polite">{active + 1} / {shots.length}</span>
            <button type="button" onClick={() => go(1)} className="grid size-10 place-items-center rounded-full hover:bg-panel" aria-label="Next photo"><ChevronIcon className="size-4 -rotate-90" /></button>
          </div>
        )}
      </dialog>
    </div>
  );
}
