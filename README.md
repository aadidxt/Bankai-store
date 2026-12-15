# BANKAI — streetwear store + admin

A fast, mobile-first online store built with **Next.js 16** (App Router, Cache Components) and **Tailwind CSS v4**. It comes with its own **admin panel**, where you manage the store's content and photos, products, inventory, orders and settings. No coding is needed for day-to-day work.

Shop pages are pre-rendered and cached, so they load almost instantly. When you save something in the admin, the shop updates right away.

## Run it

```bash
npm install
npm run dev                  # http://localhost:3000  (admin: http://localhost:3000/admin)
npm run build && npm start   # production mode
```

> On Windows, if the build complains about `@tailwindcss/oxide-win32-x64-msvc`, run
> `npm install --no-save @tailwindcss/oxide-win32-x64-msvc` once (an npm optional-dependency bug).

### First login

Open **/admin**. The first time, it asks you to create the **owner account** (name, email, password). After that, the page is a normal sign-in.

Before you put the site online, set `ADMIN_SETUP_KEY` (see below). Otherwise, whoever opens /admin first on a fresh server can create the owner account.

## The admin panel (`/admin`)

| Section | What you can do |
|---|---|
| **Dashboard** | Sales for the last 30 days and today, a 14-day sales chart, orders waiting to ship, top sellers, stock alerts |
| **Orders** | Filter by status, search, mark confirmed, packed, shipped or delivered, add courier and tracking number (customers see it on *Track order*), payment status, private notes, timeline, printable invoice / packing slip, cancel with automatic restock, CSV export |
| **Products** | Add, edit, reorder, set to draft or archive, upload photos (drag to reorder; the first is the main photo, the second shows on hover), price and MRP, category and drop, New / Bestseller labels, sizes with SKU, stock and a low-stock alert level |
| **Inventory** | Every size in one list with stock, 30-day sales, low / sold-out filters, quick *add / remove / set* with a reason (restock, return, damaged, correction), full stock history, CSV export |
| **Collections** | Categories and drops: name, URL, description, cover image, order, show or hide |
| **Coupons** | Percent or ₹ off, minimum order, usage limit, end date, *public* coupons shown on product pages |
| **Customers** | Everyone who ordered, with order count and total spent, CSV export |
| **Site content** | Homepage hero (text, buttons, image, featured products), highlights, every section on or off with its titles, brand statement, "why shop with us" boxes; announcement bar and menu links; newsletter popup; product-page texts; size guide tables |
| **Pages** | About, shipping, returns, terms, privacy and any new page, with simple formatting; choose which are linked in the footer |
| **Media** | All uploaded images, with where each one is used |
| **Subscribers** | Newsletter sign-ups from the popup and footer, CSV export |
| **Settings** | Store name, logo and description, order number prefix, contact details and social links, shipping fees and free-shipping threshold, payment methods (COD / UPI / cards), COD fee and limit, exchange window, store colours, team members, your password |

How stock works:
- Placing an order reduces stock straight away, in the same database transaction. A shopper can never buy more than you have.
- Cancelling or marking an order returned can put the items back. A tick box decides this.
- Every change is logged under *Inventory → Stock history*.

## Where the data lives

Everything is stored in a single SQLite database plus an uploads folder:

```
data/
  store.db       ← products, stock, orders, content, settings, admin accounts
  uploads/       ← images you upload
```

The folder is created and filled with sample products on first start. Set `DATA_DIR` to keep it somewhere else.

**Back it up.** To make a backup, copy the whole `data/` folder, ideally while the server is stopped. Most hosts can also take automatic disk snapshots.

## Environment variables

| Variable | Why |
|---|---|
| `NEXT_PUBLIC_SITE_URL` | Your domain, e.g. `https://bankai.in`. It is used in the sitemap and in links shared on social media |
| `ADMIN_SETUP_KEY` | A secret the first-run setup form asks for, so only you can create the owner account |
| `DATA_DIR` | Optional. Where the database and uploads are stored (default `./data`) |

## Deploying on Render

The repo includes a `render.yaml` Blueprint, so Render reads the settings from it.

1. In Render, choose **New → Blueprint** and pick this GitHub repo.
2. When Render asks for `ADMIN_SETUP_KEY`, enter any secret phrase you'll remember.
3. Click **Apply**. The first build takes a few minutes.
4. Open `https://<your-service>.onrender.com/admin`. Create the owner account straight away, using the setup key from step 2.

**The free plan is for testing only.**
- The service sleeps after about 15 minutes with no visitors. The next visit takes 30–60 seconds to wake it.
- Render's free plan has no persistent disk. Every redeploy or restart **resets the store**: orders, admin accounts, uploads and admin edits go back to the sample data. After a reset you create the owner account again.

**To keep data for real:** switch the service to a paid plan, then uncomment the `disk:` block and the `DATA_DIR` variable in `render.yaml`. Database and uploads are then stored on the disk.

**Custom domain:** add it in Render, then set `NEXT_PUBLIC_SITE_URL` (e.g. `https://bankai.in`). Until you do, the site uses its `onrender.com` address in the sitemap and in share links.

### Other hosts

Any Node host with a **persistent disk** works, for example Railway, Fly.io (with a volume) or a VPS:

- Use Node 22.13 or newer.
- Run `npm ci && npm run build`, then `npm start`.
- Point `DATA_DIR` at the disk, and serve the site over **HTTPS**. Admin login cookies are marked secure in production.

Serverless hosts with no disk (for example plain Vercel) won't keep orders or uploads.

## Before you go live

1. **Online payments.** No payment gateway is connected yet.
   - UPI and card orders are saved as *Awaiting payment*, and you collect the money yourself.
   - Until a gateway is added, consider switching UPI and cards off in *Settings → Shipping & payments* and taking COD only.
   - To add Razorpay: create the Razorpay order in `placeOrderAction` (`src/app/(shop)/actions.ts`), open Razorpay Checkout in `src/components/checkout-form.tsx`, and mark the order *Paid* from a Razorpay webhook.
2. **Shipping.** You can paste courier tracking numbers into each order today. To automate it, connect Shiprocket for pincode checks (`buy-box.tsx`) and label creation.
3. **Emails and SMS.** Order confirmation messages are not sent yet. Add a provider such as Resend or MSG91 in `placeOrderAction` and `updateOrderStatus` (`src/lib/server/orders.ts`).
4. **Content.** Replace the sample products, photos, contact details and policy text with your own, from the admin. Have your policies reviewed.
5. Set the environment variables above and take regular backups of `data/`.
