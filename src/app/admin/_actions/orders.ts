"use server";

import { addOrderNote, updateOrderStatus, updatePaymentStatus, updateShipping, STATUS_LABEL } from "@/lib/server/orders";
import { FormError, bool, str, text, type ActionResult } from "@/lib/server/form";
import { ORDER_STATUSES, PAYMENT_STATUSES, type OrderStatus, type PaymentStatus } from "@/lib/types";
import { guard, idOf } from "./guard";

export async function setOrderStatus(_: ActionResult | null, fd: FormData) {
  return guard((u) => {
    const status = str(fd, "status") as OrderStatus;
    if (!ORDER_STATUSES.includes(status)) throw new FormError("Pick a status.");
    updateOrderStatus(idOf(fd), status, { restock: bool(fd, "restock") }, u.name);
    return `Marked as ${STATUS_LABEL[status].toLowerCase()}`;
  });
}

export async function setPaymentStatus(_: ActionResult | null, fd: FormData) {
  return guard((u) => {
    const status = str(fd, "payment") as PaymentStatus;
    if (!PAYMENT_STATUSES.includes(status)) throw new FormError("Pick a payment status.");
    updatePaymentStatus(idOf(fd), status, u.name);
    return "Payment updated";
  });
}

export async function saveShipping(_: ActionResult | null, fd: FormData) {
  return guard((u) => {
    const trackingUrl = str(fd, "trackingUrl", { max: 400 });
    if (trackingUrl && !/^https?:\/\//.test(trackingUrl)) throw new FormError("Tracking link must start with https://");
    const id = idOf(fd);
    updateShipping(id, { courier: str(fd, "courier", { max: 60 }), trackingNumber: str(fd, "trackingNumber", { max: 80 }), trackingUrl }, u.name);
    if (bool(fd, "markShipped")) updateOrderStatus(id, "shipped", { restock: false }, u.name);
    return "Shipping details saved";
  });
}

export async function saveOrderNote(_: ActionResult | null, fd: FormData) {
  return guard((u) => {
    const note = text(fd, "note", 2000);
    if (!note) throw new FormError("Write a note first.");
    addOrderNote(idOf(fd), note, u.name);
    return "Note added";
  });
}
