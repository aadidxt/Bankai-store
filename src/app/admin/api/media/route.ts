import { connection } from "next/server";
import { getAdmin } from "@/lib/server/auth";
import { listMedia } from "@/lib/server/content";

export async function GET() {
  await connection();
  if (!(await getAdmin())) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json({ media: listMedia() });
}
