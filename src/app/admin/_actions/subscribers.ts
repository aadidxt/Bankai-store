"use server";

import { deleteSubscriber } from "@/lib/server/content";
import type { ActionResult } from "@/lib/server/form";
import { guard, idOf } from "./guard";

export async function deleteSubscriberAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    deleteSubscriber(idOf(fd));
    return "Subscriber removed";
  });
}
