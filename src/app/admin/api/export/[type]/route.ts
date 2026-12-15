import { getAdmin } from "@/lib/server/auth";
import { listInventory } from "@/lib/server/catalog";
import { listSubscribers } from "@/lib/server/content";
import { listCustomers, ordersForExport } from "@/lib/server/orders";

function csv(rows: (string | number | null | undefined)[][]) {
  const cell = (v: string | number | null | undefined) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // stop spreadsheet formula injection
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n");
}

export async function GET(_req: Request, { params }: RouteContext<"/admin/api/export/[type]">) {
  if (!(await getAdmin())) return new Response("Unauthorized", { status: 401 });
  const { type } = await params;
  let rows: (string | number | null)[][];

  if (type === "orders") {
    rows = [["Order", "Date", "Status", "Payment", "Payment status", "Customer", "Phone", "Email", "Address", "City", "State", "Pincode", "Items", "Subtotal", "Discount", "Shipping", "COD fee", "Total", "Coupon", "Courier", "Tracking"]];
    for (const o of ordersForExport())
      rows.push([
        String(o.number), String(o.created_at), String(o.status), String(o.payment_method), String(o.payment_status), String(o.name), String(o.phone), String(o.email),
        `${o.address1} ${o.address2}`.trim(), String(o.city), String(o.state), String(o.pincode), String(o.items ?? ""), Number(o.subtotal), Number(o.discount),
        Number(o.shipping), Number(o.cod_fee), Number(o.total), o.coupon_code ? String(o.coupon_code) : "", String(o.courier), String(o.tracking_number),
      ]);
  } else if (type === "inventory") {
    rows = [["Product", "Size", "SKU", "Stock", "Low stock at", "Sold (30 days)", "Status"]];
    for (const r of listInventory()) rows.push([r.productName, r.size, r.sku, r.stock, r.lowStockAt, r.sold30, r.productStatus]);
  } else if (type === "customers") {
    rows = [["Name", "Phone", "Email", "City", "Orders", "Total spent", "Last order"]];
    for (const c of listCustomers()) rows.push([c.name, c.phone, c.email, c.city, c.orders, c.spent, c.lastOrder]);
  } else if (type === "subscribers") {
    rows = [["Email", "Source", "Subscribed"]];
    for (const s of listSubscribers()) rows.push([s.email, s.source, s.createdAt]);
  } else return new Response("Not found", { status: 404 });

  return new Response(csv(rows), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${type}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
