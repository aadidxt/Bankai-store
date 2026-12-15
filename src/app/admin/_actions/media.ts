"use server";

import { unlink } from "node:fs/promises";
import path from "node:path";
import { deleteMediaRow, detachMedia, getMedia, mediaUsage } from "@/lib/server/content";
import { UPLOAD_DIR } from "@/lib/server/db";
import { FormError, bool, type ActionResult } from "@/lib/server/form";
import { guard, idOf } from "./guard";

export async function deleteMediaAction(_: ActionResult | null, fd: FormData) {
  return guard(async () => {
    const m = getMedia(idOf(fd));
    if (!m) throw new FormError("That image was already deleted.");
    const used = mediaUsage(m.url);
    if (used.length && !bool(fd, "force")) throw new FormError(`This image is in use (${used.join(", ")}). Remove it there first.`);
    detachMedia(m.url);
    deleteMediaRow(m.id);
    const file = path.basename(m.url);
    if (/^[a-f0-9]{20,64}\.(jpg|png|webp|avif|gif)$/.test(file)) await unlink(path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, file)).catch(() => {});
    return "Image deleted";
  });
}
