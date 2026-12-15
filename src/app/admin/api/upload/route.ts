import { createHash } from "node:crypto";
import { writeFile, access } from "node:fs/promises";
import path from "node:path";
import { getAdmin } from "@/lib/server/auth";
import { UPLOAD_DIR } from "@/lib/server/db";
import { addMedia } from "@/lib/server/content";

const MAX_BYTES = 10 * 1024 * 1024;

/** Detect the real file type from its first bytes (never trust the extension). */
function sniff(b: Uint8Array): { ext: string; mime: string } | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...b.slice(from, to));
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (b[0] === 0x89 && ascii(1, 4) === "PNG") return { ext: "png", mime: "image/png" };
  if (ascii(0, 4) === "GIF8") return { ext: "gif", mime: "image/gif" };
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return { ext: "webp", mime: "image/webp" };
  if (ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))) return { ext: "avif", mime: "image/avif" };
  return null;
}

export async function POST(request: Request) {
  if (!(await getAdmin())) return Response.json({ error: "Please sign in again." }, { status: 401 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Upload failed. Try again." }, { status: 400 });
  }
  const files = form.getAll("files").filter((f): f is File => f instanceof File).slice(0, 20);
  if (!files.length) return Response.json({ error: "No files received." }, { status: 400 });

  const uploaded = [];
  const errors: string[] = [];
  for (const file of files) {
    if (file.size > MAX_BYTES) {
      errors.push(`${file.name}: larger than 10 MB`);
      continue;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = sniff(bytes);
    if (!type) {
      errors.push(`${file.name}: use JPG, PNG, WebP, AVIF or GIF`);
      continue;
    }
    const name = `${createHash("sha256").update(bytes).digest("hex").slice(0, 32)}.${type.ext}`;
    const dest = path.join(/*turbopackIgnore: true*/ UPLOAD_DIR, name);
    try {
      await access(dest);
    } catch {
      await writeFile(dest, bytes);
    }
    uploaded.push(addMedia({ url: `/media/${name}`, filename: file.name.slice(0, 200), mime: type.mime, size: file.size }));
  }
  return Response.json({ uploaded, errors });
}
