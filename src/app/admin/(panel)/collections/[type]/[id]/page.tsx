import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { listCategories, listDrops } from "@/lib/server/catalog";
import { Card, Field, PageHeader, btnDanger, btnPrimary, inputCls, PageSkeleton } from "../../../../_ui/ui";
import { ActionForm, ConfirmSubmit, Submit } from "../../../../_ui/client";
import { ImageField } from "../../../../_ui/media";
import { deleteCollectionAction, saveCollectionAction } from "../../../../_actions/collections";
import { AccentInput } from "./accent-input";

export const metadata: Metadata = { title: "Collection" };

export default function CollectionEditPage(props: PageProps<"/admin/collections/[type]/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <CollectionEditPageContent {...props} />
    </Suspense>
  );
}

async function CollectionEditPageContent({ params }: PageProps<"/admin/collections/[type]/[id]">) {
  await requireAdmin();
  const { type, id } = await params;
  if (type !== "categories" && type !== "drops") notFound();
  const isNew = id === "new";
  const isDrop = type === "drops";
  const item = isNew ? undefined : isDrop ? listDrops().find((d) => d.id === Number(id)) : listCategories().find((c) => c.id === Number(id));
  if (!isNew && !item) notFound();
  const drop = isDrop ? (item as ReturnType<typeof listDrops>[number] | undefined) : undefined;
  const cat = !isDrop ? (item as ReturnType<typeof listCategories>[number] | undefined) : undefined;
  const noun = isDrop ? "drop" : "category";

  return (
    <>
      <PageHeader back={{ href: "/admin/collections", label: "Collections" }} title={item ? item.name : `New ${noun}`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <ActionForm action={saveCollectionAction} className="space-y-6 lg:col-span-2">
          <input type="hidden" name="type" value={type} />
          {item && <input type="hidden" name="id" value={item.id} />}
          <Card title="Details">
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Name">
                  <input name="name" required defaultValue={item?.name} className={inputCls} placeholder={isDrop ? "Neon Ronin" : "Oversized Tees"} />
                </Field>
                <Field label="URL" hint="Leave empty to create it from the name.">
                  <input name="slug" defaultValue={item?.slug} className={inputCls} placeholder="neon-ronin" />
                </Field>
              </div>
              {isDrop ? (
                <>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Drop number" hint="Shown large on the drop card, e.g. #04">
                      <input name="number" defaultValue={drop?.number ?? ""} className={inputCls} placeholder="#04" />
                    </Field>
                    <AccentInput defaultValue={drop?.accent ?? "#d4ff3a"} />
                  </div>
                  <Field label="Story" hint="One or two lines about this drop.">
                    <textarea name="blurb" rows={3} defaultValue={drop?.blurb} className={inputCls} />
                  </Field>
                  <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" name="visible" defaultChecked={drop?.visible ?? true} className="size-4 accent-neutral-900" />
                    Visible in the shop
                  </label>
                </>
              ) : (
                <Field label="Description" hint="Shown at the top of the collection page.">
                  <textarea name="description" rows={3} defaultValue={cat?.description} className={inputCls} />
                </Field>
              )}
            </div>
          </Card>
          <Card title="Cover image" description={isDrop ? "Optional. Without one, the drop card shows its accent colour and a product." : "Shown in the homepage category row. Without one, a product from this category is used."}>
            <ImageField name="image" defaultValue={item?.image ?? null} aspect="aspect-[4/5]" />
          </Card>
          <Submit className={btnPrimary}>{isNew ? `Create ${noun}` : "Save"}</Submit>
        </ActionForm>

        {item && (
          <Card title={`Delete ${noun}`} description={`Products in it stay in the shop; they just won't belong to this ${noun} any more.`}>
            <ActionForm action={deleteCollectionAction}>
              <input type="hidden" name="type" value={type} />
              <input type="hidden" name="id" value={item.id} />
              <ConfirmSubmit className={btnDanger} message={`Delete the ${noun} “${item.name}”?`}>Delete {noun}</ConfirmSubmit>
            </ActionForm>
          </Card>
        )}
      </div>
    </>
  );
}
