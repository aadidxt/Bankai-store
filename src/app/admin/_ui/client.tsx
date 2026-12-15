"use client";

import { createContext, startTransition, useActionState, useContext, useEffect, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import type { ActionResult } from "@/lib/server/form";
import { btnPrimary } from "./ui";

type Action = (prev: ActionResult | null, fd: FormData) => Promise<ActionResult>;

const Pending = createContext<boolean | null>(null);
/** Pending state of the surrounding ActionForm (falls back to native form status). */
function usePending() {
  const ctx = useContext(Pending);
  const { pending } = useFormStatus();
  return ctx ?? pending;
}

/**
 * A form wired to a server action, with saving state and a success/error message.
 *
 * Once the page is interactive, onSubmit runs the action inside a transition so
 * React doesn't clear what was typed when the server reports a validation error.
 * `action` is still set so a submit before JavaScript loads posts to the server
 * action (never a GET that would put passwords in the URL).
 */
export function ActionForm({
  action,
  children,
  className = "",
  resetOnSuccess = false,
  id,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  id?: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  const [dismissed, setDismissed] = useState<number | undefined>(undefined);
  const visible = state && state.at !== dismissed ? state : null;

  useEffect(() => {
    if (!state?.ok) return;
    if (resetOnSuccess) ref.current?.reset();
    const t = setTimeout(() => setDismissed(state.at), 3500);
    return () => clearTimeout(t);
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      className={className}
      id={id}
      action={formAction}
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
        startTransition(() => formAction(fd));
      }}
    >
      <Pending.Provider value={pending}>{children}</Pending.Provider>
      {visible && (
        <div
          role={visible.ok ? "status" : "alert"}
          className={`fixed bottom-5 left-1/2 z-[80] -translate-x-1/2 animate-pop rounded-lg px-4 py-2.5 text-sm font-medium shadow-lg ${
            visible.ok ? "bg-neutral-900 text-white" : "bg-red-600 text-white"
          }`}
        >
          {visible.ok ? `✓ ${visible.message ?? "Saved"}` : visible.error}
          {!visible.ok && (
            <button type="button" onClick={() => setDismissed(visible.at)} className="ml-3 opacity-80 hover:opacity-100" aria-label="Dismiss">✕</button>
          )}
        </div>
      )}
    </form>
  );
}

export function Submit({ children = "Save", className = btnPrimary, pendingText = "Saving…", name, value, formNoValidate }: { children?: React.ReactNode; className?: string; pendingText?: string; name?: string; value?: string; formNoValidate?: boolean }) {
  const pending = usePending();
  return (
    <button type="submit" className={className} disabled={pending} name={name} value={value} formNoValidate={formNoValidate}>
      {pending ? pendingText : children}
    </button>
  );
}

/** Submit button that asks for confirmation first (for deletes etc.). */
export function ConfirmSubmit({ children, message, className, name, value }: { children: React.ReactNode; message: string; className: string; name?: string; value?: string }) {
  const pending = usePending();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      className={className}
      disabled={pending}
      formNoValidate
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {pending ? "Working…" : children}
    </button>
  );
}

/** Select that submits its GET form on change (filters). */
export function AutoSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1500);
      }}
      className="text-xs font-medium text-neutral-500 underline-offset-2 hover:text-neutral-900 hover:underline"
    >
      {done ? "Copied" : label}
    </button>
  );
}

export function PrintButton({ className }: { className: string }) {
  return (
    <button type="button" onClick={() => window.print()} className={className}>
      Print
    </button>
  );
}
