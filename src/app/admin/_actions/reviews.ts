"use server";

import { deleteReview, setReviewReply, setReviewStatus } from "@/lib/server/reviews";
import { markAlertsNotified } from "@/lib/server/stock-alerts";
import { FormError, str, text, type ActionResult } from "@/lib/server/form";
import { guard, idOf } from "./guard";

export async function reviewStatusAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    const status = str(fd, "status");
    if (status !== "approved" && status !== "hidden") throw new FormError("Pick approve or hide.");
    setReviewStatus(idOf(fd), status);
    return status === "approved" ? "Review is live" : "Review hidden";
  });
}

export async function reviewReplyAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    setReviewReply(idOf(fd), text(fd, "reply", 1000));
    return "Reply saved";
  });
}

export async function deleteReviewAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    deleteReview(idOf(fd));
    return "Review deleted";
  });
}

export async function alertsNotifiedAction(_: ActionResult | null, fd: FormData) {
  return guard(() => {
    markAlertsNotified(idOf(fd));
    return "Marked as notified";
  });
}
