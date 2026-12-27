import { revalidateTag } from "next/cache";
import { STORE_TAG } from "@/lib/data";
import { releaseUnpaidOrders } from "@/lib/server/release-unpaid";

// Pinged every few minutes by src/instrumentation.ts. Safe if anyone else calls
// it: it takes no input, does the same work each time and runs at most once a minute.
export async function POST() {
  const changed = await releaseUnpaidOrders();
  if (changed) revalidateTag(STORE_TAG, { expire: 0 }); // stock came back → refresh product pages
  return new Response(null, { status: 204 });
}
