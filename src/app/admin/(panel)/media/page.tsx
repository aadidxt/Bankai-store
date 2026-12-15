import type { Metadata } from "next";
import Image from "next/image";
import { requireAdmin } from "@/lib/server/auth";
import { listMedia, mediaUsage } from "@/lib/server/content";
import { Badge, Empty, PageHeader, fmtDate } from "../../_ui/ui";
import { ActionForm, ConfirmSubmit, CopyButton } from "../../_ui/client";
import { MediaUploader } from "../../_ui/media";
import { deleteMediaAction } from "../../_actions/media";

export const metadata: Metadata = { title: "Media" };

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.round(n / 1024)} KB`);

export default async function MediaPage() {
  await requireAdmin();
  const media = listMedia().map((m) => ({ ...m, used: mediaUsage(m.url) }));
  return (
    <>
      <PageHeader title="Media" description="Every image you upload. The store automatically resizes and compresses them for fast loading." />
      <MediaUploader />
      {media.length ? (
        <ul className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {media.map((m) => (
            <li key={m.id} className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
              <div className="relative aspect-square bg-neutral-100">
                <Image src={m.url} alt={m.filename} fill sizes="(min-width: 1024px) 20vw, 50vw" className="object-cover" />
              </div>
              <div className="space-y-1.5 p-3">
                <p className="truncate text-xs font-medium" title={m.filename}>{m.filename}</p>
                <p className="text-[11px] text-neutral-500">{kb(m.size)} · {fmtDate(m.createdAt)}</p>
                <div title={m.used.join("\n")}>{m.used.length ? <Badge tone="green">Used in {m.used.length} place{m.used.length === 1 ? "" : "s"}</Badge> : <Badge>Not used</Badge>}</div>
                <div className="flex items-center justify-between pt-1">
                  <CopyButton text={m.url} label="Copy link" />
                  <ActionForm action={deleteMediaAction}>
                    <input type="hidden" name="id" value={m.id} />
                    {m.used.length > 0 && <input type="hidden" name="force" value="1" />}
                    <ConfirmSubmit
                      className="text-xs font-medium text-red-600 hover:underline"
                      message={m.used.length ? `This image is used in: ${m.used.join(", ")}. Delete it anyway? It will be removed from products and collections. Site content using it will need a new image.` : "Delete this image?"}
                    >
                      Delete
                    </ConfirmSubmit>
                  </ActionForm>
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-6"><Empty title="No images yet" text="Upload product photos, banners and your logo here, or straight from any product or content page." /></div>
      )}
    </>
  );
}
