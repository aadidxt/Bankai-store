"use server";

import { deleteCollection, moveCollection, saveCategory, saveDrop } from "@/lib/server/catalog";
import { bool, hex, image, slug, str, text, type ActionResult } from "@/lib/server/form";
import { guard, idOf } from "./guard";

const tableOf = (fd: FormData) => (fd.get("type") === "drops" ? "drops" : "categories");

export async function saveCollectionAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    const id = Number(fd.get("id")) || undefined;
    const name = str(fd, "name", { max: 80, required: "Give it a name." });
    const base = { id, name, slug: slug(fd, "slug", name), image: image(fd, "image") };
    if (tableOf(fd) === "drops") {
      saveDrop({ ...base, number: str(fd, "number", { max: 10 }), blurb: text(fd, "blurb", 600), accent: hex(fd, "accent", "Accent colour"), visible: bool(fd, "visible") });
    } else {
      saveCategory({ ...base, description: text(fd, "description", 600) });
    }
    return id ? "Saved" : { redirect: "/admin/collections" };
  });
}

export async function deleteCollectionAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    deleteCollection(tableOf(fd), idOf(fd));
    return { redirect: "/admin/collections" };
  });
}

export async function moveCollectionAction(fd: FormData) {
  await guard(() => moveCollection(tableOf(fd), idOf(fd), fd.get("dir") === "up" ? -1 : 1));
}
