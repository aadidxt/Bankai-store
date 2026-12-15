import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { getPageById } from "@/lib/server/content";
import { Card, Field, PageHeader, btnDanger, btnPrimary, inputCls, PageSkeleton } from "../../../_ui/ui";
import { ActionForm, ConfirmSubmit, Submit } from "../../../_ui/client";
import { deletePageAction, savePageAction } from "../../../_actions/pages";

export const metadata: Metadata = { title: "Edit page" };

export default function EditPage(props: PageProps<"/admin/pages/[id]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <EditPageContent {...props} />
    </Suspense>
  );
}

async function EditPageContent({ params }: PageProps<"/admin/pages/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const page = id === "new" ? undefined : getPageById(Number(id));
  if (id !== "new" && !page) notFound();

  return (
    <>
      <PageHeader
        back={{ href: "/admin/pages", label: "Pages" }}
        title={page?.title ?? "New page"}
        actions={page && <a href={`/pages/${page.slug}`} target="_blank" className="text-sm font-medium text-neutral-500 hover:text-neutral-900">View page ↗</a>}
      />
      <div className="grid gap-6 lg:grid-cols-3">
        <ActionForm action={savePageAction} className="space-y-6 lg:col-span-2">
          {page && <input type="hidden" name="id" value={page.id} />}
          <Card>
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Title"><input name="title" required defaultValue={page?.title} className={inputCls} /></Field>
                <Field label="Address" hint="yourstore.com/pages/…"><input name="slug" defaultValue={page?.slug} placeholder="from the title" className={inputCls} /></Field>
              </div>
              <Field label="Content">
                <textarea name="body" rows={20} defaultValue={page?.body} className={`${inputCls} font-mono text-[13px] leading-relaxed`} />
              </Field>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="showInFooter" defaultChecked={page?.showInFooter ?? true} className="size-4 accent-neutral-900" /> Link this page in the footer
              </label>
              <Submit className={btnPrimary}>{page ? "Save page" : "Create page"}</Submit>
            </div>
          </Card>
        </ActionForm>
        <div className="space-y-6">
          <Card title="Formatting">
            <ul className="space-y-2 text-sm text-neutral-600">
              <li><code className="rounded bg-neutral-100 px-1">## Heading</code> for a section title</li>
              <li><code className="rounded bg-neutral-100 px-1">- item</code> for a bullet list</li>
              <li><code className="rounded bg-neutral-100 px-1">**bold**</code> for <b>bold</b></li>
              <li><code className="rounded bg-neutral-100 px-1">[text](/pages/returns)</code> for a link</li>
              <li>An empty line starts a new paragraph.</li>
            </ul>
          </Card>
          {page && (
            <Card title="Delete page" description="Links to this page will stop working.">
              <ActionForm action={deletePageAction}>
                <input type="hidden" name="id" value={page.id} />
                <ConfirmSubmit className={btnDanger} message={`Delete the page “${page.title}”?`}>Delete page</ConfirmSubmit>
              </ActionForm>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
