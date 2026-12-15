"use server";

import { deletePage, savePage } from "@/lib/server/content";
import { bool, slug, str, text, type ActionResult } from "@/lib/server/form";
import { guard, idOf } from "./guard";

export async function savePageAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    const id = Number(fd.get("id")) || undefined;
    const title = str(fd, "title", { max: 100, required: "Give the page a title." });
    const newId = savePage({ id, title, slug: slug(fd, "slug", title), body: text(fd, "body", 50000), showInFooter: bool(fd, "showInFooter") });
    return id ? "Page saved" : { redirect: `/admin/pages/${newId}` };
  });
}

export async function deletePageAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    deletePage(idOf(fd));
    return { redirect: "/admin/pages" };
  });
}
