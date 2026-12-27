"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { btn, btnPrimary } from "./ui";

type MediaItem = { id: number; url: string; filename: string; size: number };

async function uploadFiles(files: FileList | File[]): Promise<{ urls: string[]; errors: string[] }> {
  const fd = new FormData();
  for (const f of Array.from(files)) fd.append("files", f);
  const res = await fetch("/admin/api/upload", { method: "POST", body: fd });
  const json = await res.json().catch(() => ({ error: "Upload failed" }));
  if (!res.ok) return { urls: [], errors: [json.error ?? "Upload failed"] };
  return { urls: (json.uploaded as MediaItem[]).map((m) => m.url), errors: json.errors ?? [] };
}

function useUploader(onDone: (urls: string[]) => void) {
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  async function upload(files: FileList | File[] | null) {
    if (!files || !files.length) return;
    setBusy(true);
    setErrors([]);
    try {
      const r = await uploadFiles(files);
      setErrors(r.errors);
      if (r.urls.length) onDone(r.urls);
    } catch {
      setErrors(["Upload failed. Check your connection."]);
    } finally {
      setBusy(false);
    }
  }
  return { busy, errors, upload };
}

/** Browse previously uploaded images. */
function LibraryDialog({ open, onClose, onPick, multiple }: { open: boolean; onClose: () => void; onPick: (urls: string[]) => void; multiple: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      setPicked([]);
      fetch("/admin/api/media")
        .then((r) => r.json())
        .then((j) => setItems(j.media ?? []))
        .catch(() => setItems([]));
    }
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog ref={ref} onClose={onClose} className="m-auto w-[min(860px,calc(100%-2rem))] rounded-xl bg-white p-0 shadow-2xl backdrop:bg-black/50">
      <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3">
        <h2 className="font-semibold">Media library</h2>
        <button type="button" onClick={onClose} className="text-neutral-500 hover:text-neutral-900" aria-label="Close">✕</button>
      </div>
      <div className="max-h-[60vh] overflow-y-auto p-5">
        {!items ? (
          <p className="text-sm text-neutral-500">Loading…</p>
        ) : !items.length ? (
          <p className="text-sm text-neutral-500">No images yet. Upload some first.</p>
        ) : (
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {items.map((m) => {
              const on = picked.includes(m.url);
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPicked(multiple ? (on ? picked.filter((u) => u !== m.url) : [...picked, m.url]) : [m.url])}
                  className={`relative aspect-square overflow-hidden rounded-lg border-2 bg-neutral-100 ${on ? "border-neutral-900" : "border-transparent hover:border-neutral-300"}`}
                  title={m.filename}
                >
                  <Image src={m.url} alt={m.filename} fill sizes="160px" className="object-cover" />
                  {on && <span className="absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-neutral-900 text-xs text-white">✓</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>
      <div className="flex justify-end gap-2 border-t border-neutral-200 px-5 py-3">
        <button type="button" onClick={onClose} className={btn}>Cancel</button>
        <button
          type="button"
          disabled={!picked.length}
          onClick={() => {
            onPick(picked);
            onClose();
          }}
          className={btnPrimary}
        >
          {multiple ? `Add ${picked.length || ""} image${picked.length === 1 ? "" : "s"}` : "Use image"}
        </button>
      </div>
    </dialog>
  );
}

/** Single image (logo, hero image, collection cover…). Submits its URL as `name`. */
export function ImageField({ name, defaultValue, aspect = "aspect-[4/3]", contain = false }: { name: string; defaultValue: string | null; aspect?: string; contain?: boolean }) {
  const [value, setValue] = useState<string | null>(defaultValue);
  const [lib, setLib] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { busy, errors, upload } = useUploader((urls) => setValue(urls[0]));

  return (
    <div>
      <input type="hidden" name={name} value={value ?? ""} />
      <div
        className={`relative ${aspect} w-full max-w-xs overflow-hidden rounded-lg border-2 border-dashed border-neutral-300 bg-neutral-50`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(e.dataTransfer.files);
        }}
      >
        {value ? (
          <Image src={value} alt="" fill sizes="320px" className={contain ? "object-contain p-2" : "object-cover"} />
        ) : (
          <div className="absolute inset-0 grid place-items-center p-4 text-center text-xs text-neutral-500">{busy ? "Uploading…" : "Drop an image here"}</div>
        )}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={() => input.current?.click()} disabled={busy}>{busy ? "Uploading…" : value ? "Replace" : "Upload"}</button>
        <button type="button" className={btn} onClick={() => setLib(true)}>Library</button>
        {value && <button type="button" className={btn} onClick={() => setValue(null)}>Remove</button>}
      </div>
      <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" hidden onChange={(e) => upload(e.target.files)} />
      {errors.map((er) => <p key={er} className="mt-1 text-xs text-red-600">{er}</p>)}
      <LibraryDialog open={lib} onClose={() => setLib(false)} onPick={(u) => setValue(u[0])} multiple={false} />
    </div>
  );
}

/** Ordered list of product photos. Submits a JSON array as `name`. */
export function ImagesField({ name, defaultValue }: { name: string; defaultValue: string[] }) {
  const [list, setList] = useState<string[]>(defaultValue);
  const [lib, setLib] = useState(false);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const id = useId();
  const { busy, errors, upload } = useUploader((urls) => setList((l) => [...l, ...urls.filter((u) => !l.includes(u))].slice(0, 12)));

  const move = (from: number, to: number) =>
    setList((l) => {
      if (to < 0 || to >= l.length) return l;
      const next = [...l];
      const [x] = next.splice(from, 1);
      next.splice(to, 0, x);
      return next;
    });

  return (
    <div>
      <input type="hidden" name={name} value={JSON.stringify(list)} />
      <div
        className="grid grid-cols-3 gap-3 sm:grid-cols-4"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
        }}
      >
        {list.map((url, i) => (
          <div
            key={url}
            draggable
            onDragStart={() => setDragIndex(i)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              if (dragIndex != null && !e.dataTransfer.files.length) {
                e.stopPropagation();
                move(dragIndex, i);
                setDragIndex(null);
              }
            }}
            className={`group relative aspect-[4/5] cursor-grab overflow-hidden rounded-lg border bg-neutral-100 ${i === 0 ? "border-neutral-900" : "border-neutral-200"}`}
          >
            <Image src={url} alt={`Photo ${i + 1}`} fill sizes="200px" className="object-cover" />
            {i === 0 && <span className="absolute left-1.5 top-1.5 rounded bg-neutral-900 px-1.5 py-0.5 text-[10px] font-semibold text-white">Main</span>}
            {i === 1 && <span className="absolute left-1.5 top-1.5 rounded bg-white/90 px-1.5 py-0.5 text-[10px] font-semibold text-neutral-800">Hover</span>}
            <div className="absolute inset-x-1.5 bottom-1.5 flex justify-between opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
              <span className="flex gap-1">
                <button type="button" onClick={() => move(i, i - 1)} disabled={i === 0} className="grid size-7 place-items-center rounded bg-white/95 text-sm shadow disabled:opacity-40" aria-label="Move left">←</button>
                <button type="button" onClick={() => move(i, i + 1)} disabled={i === list.length - 1} className="grid size-7 place-items-center rounded bg-white/95 text-sm shadow disabled:opacity-40" aria-label="Move right">→</button>
              </span>
              <button type="button" onClick={() => setList((l) => l.filter((u) => u !== url))} className="grid size-7 place-items-center rounded bg-white/95 text-sm text-red-600 shadow" aria-label="Remove photo">✕</button>
            </div>
          </div>
        ))}
        {list.length < 12 && (
          <label htmlFor={id} className="grid aspect-[4/5] cursor-pointer place-items-center rounded-lg border-2 border-dashed border-neutral-300 bg-neutral-50 p-3 text-center text-xs text-neutral-500 hover:border-neutral-500">
            {busy ? "Uploading…" : <span><b className="block text-lg leading-none text-neutral-700">+</b>Add photos<br />or drop here</span>}
          </label>
        )}
      </div>
      <input id={id} ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,image/gif" hidden onChange={(e) => upload(e.target.files)} />
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" className={btn} onClick={() => setLib(true)}>Choose from library</button>
        <p className="text-xs text-neutral-500">First photo is the main image, second shows on hover. Drag to reorder. Portrait 4:5 looks best.</p>
      </div>
      {errors.map((er) => <p key={er} className="mt-1 text-xs text-red-600">{er}</p>)}
      <LibraryDialog open={lib} onClose={() => setLib(false)} onPick={(u) => setList((l) => [...l, ...u.filter((x) => !l.includes(x))].slice(0, 12))} multiple />
    </div>
  );
}

/** Upload button for the media library page. */
export function MediaUploader() {
  const input = useRef<HTMLInputElement>(null);
  const { busy, errors, upload } = useUploader(() => window.location.reload());
  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        upload(e.dataTransfer.files);
      }}
      className="rounded-xl border-2 border-dashed border-neutral-300 bg-white p-8 text-center"
    >
      <p className="text-sm text-neutral-600">Drag images here, or</p>
      <button type="button" className={`${btnPrimary} mt-3`} onClick={() => input.current?.click()} disabled={busy}>{busy ? "Uploading…" : "Upload images"}</button>
      <p className="mt-2 text-xs text-neutral-500">JPG, PNG, WebP, AVIF or GIF · up to 10 MB each</p>
      <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,image/gif" hidden onChange={(e) => upload(e.target.files)} />
      {errors.map((er) => <p key={er} className="mt-1 text-xs text-red-600">{er}</p>)}
    </div>
  );
}
