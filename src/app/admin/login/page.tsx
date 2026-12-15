import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { countUsers, getAdmin } from "@/lib/server/auth";
import { ActionForm, Submit } from "../_ui/client";
import { inputCls, btnPrimary, Field } from "../_ui/ui";
import { loginAction, setupAction } from "./actions";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-12">
      <div className="w-full max-w-sm">
        <p className="mb-6 text-center text-xs font-semibold uppercase tracking-[0.25em] text-neutral-500">Store admin</p>
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
          <Suspense fallback={<div className="h-72 animate-pulse rounded-lg bg-neutral-100" />}>
            <LoginForms />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function LoginForms() {
  if (await getAdmin()) redirect("/admin");
  const firstRun = countUsers() === 0;

  if (firstRun) {
    return (
      <>
        <h1 className="text-xl font-semibold">Create your owner account</h1>
        <p className="mt-1 text-sm text-neutral-500">This is the first time the admin is opened. The account you create here can manage everything.</p>
        <ActionForm action={setupAction} className="mt-6 space-y-4">
          {process.env.ADMIN_SETUP_KEY && (
            <Field label="Setup key" hint="The ADMIN_SETUP_KEY value from your server settings.">
              <input name="setupKey" type="password" required className={inputCls} />
            </Field>
          )}
          <Field label="Your name">
            <input name="name" required autoComplete="name" className={inputCls} />
          </Field>
          <Field label="Email">
            <input name="email" type="email" required autoComplete="email" className={inputCls} />
          </Field>
          <Field label="Password" hint="At least 10 characters, with letters and numbers.">
            <input name="password" type="password" required minLength={10} autoComplete="new-password" className={inputCls} />
          </Field>
          <Field label="Confirm password">
            <input name="confirm" type="password" required minLength={10} autoComplete="new-password" className={inputCls} />
          </Field>
          <Submit className={`${btnPrimary} w-full`} pendingText="Creating…">Create account</Submit>
        </ActionForm>
      </>
    );
  }

  return (
    <>
      <h1 className="text-xl font-semibold">Sign in</h1>
      <p className="mt-1 text-sm text-neutral-500">Manage products, orders, stock and site content.</p>
      <ActionForm action={loginAction} className="mt-6 space-y-4">
        <Field label="Email">
          <input name="email" type="email" required autoComplete="username" autoFocus className={inputCls} />
        </Field>
        <Field label="Password">
          <input name="password" type="password" required autoComplete="current-password" className={inputCls} />
        </Field>
        <Submit className={`${btnPrimary} w-full`} pendingText="Signing in…">Sign in</Submit>
      </ActionForm>
    </>
  );
}
