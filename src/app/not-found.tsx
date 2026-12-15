import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-28 text-center">
      <p className="font-display text-[9rem] leading-none text-acid">404</p>
      <h1 className="mt-4 font-display text-4xl uppercase">This page dipped</h1>
      <p className="mt-3 text-muted">It may have sold out or moved. Let&apos;s get you back to the good stuff.</p>
      <div className="mt-8 flex justify-center gap-3">
        <Link href="/" className="btn-secondary">Home</Link>
        <Link href="/collections/all" className="btn-primary">Shop all</Link>
      </div>
    </div>
  );
}
