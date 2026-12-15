import Link from "next/link";
import { Fragment } from "react";

// Tiny, safe formatter for pages written in the admin.
// Supports: "## Heading", "- list item", **bold**, [link text](/url), blank line = paragraph.
// Text is rendered as React text, so no HTML can be injected.

function inline(text: string, key: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return parts.map((part, i) => {
    const k = `${key}-${i}`;
    const bold = part.match(/^\*\*([^*]+)\*\*$/);
    if (bold) return <strong key={k} className="font-semibold text-bone">{bold[1]}</strong>;
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/);
    if (link) {
      const href = link[2];
      if (href.startsWith("/")) return <Link key={k} href={href} className="text-bone underline underline-offset-4 hover:text-acid">{link[1]}</Link>;
      if (/^(https?:|mailto:|tel:)/.test(href))
        return <a key={k} href={href} target="_blank" rel="noopener noreferrer" className="text-bone underline underline-offset-4 hover:text-acid">{link[1]}</a>;
      return <Fragment key={k}>{link[1]}</Fragment>;
    }
    return <Fragment key={k}>{part}</Fragment>;
  });
}

export function RichText({ text }: { text: string }) {
  const blocks = text.replace(/\r/g, "").split(/\n{2,}/);
  return (
    <div className="space-y-5 leading-relaxed text-muted">
      {blocks.map((block, bi) => {
        const lines = block.split("\n").filter((l) => l.trim());
        const out: React.ReactNode[] = [];
        let list: string[] = [];
        const flush = () => {
          if (list.length) {
            out.push(
              <ul key={`l${out.length}`} className="list-disc space-y-1.5 pl-5">
                {list.map((li, i) => <li key={i}>{inline(li, `${bi}-li-${i}`)}</li>)}
              </ul>,
            );
            list = [];
          }
        };
        lines.forEach((line, li) => {
          const t = line.trim();
          if (t.startsWith("## ")) {
            flush();
            out.push(<h2 key={`h${li}`} className="pt-3 text-lg font-semibold text-bone">{t.slice(3)}</h2>);
          } else if (t.startsWith("- ")) list.push(t.slice(2));
          else {
            flush();
            out.push(<p key={`p${li}`}>{inline(t, `${bi}-${li}`)}</p>);
          }
        });
        flush();
        return <Fragment key={bi}>{out}</Fragment>;
      })}
    </div>
  );
}
