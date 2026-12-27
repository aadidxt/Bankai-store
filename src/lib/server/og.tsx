import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { LOGO_NAME } from "../logo";
import type { Settings } from "../types";

export const OG_SIZE = { width: 1200, height: 630 };

/** The picture shown when a link is shared on WhatsApp, Instagram or X: headline over the sliced disc. */
export async function ogCard({ theme, brand, title, note }: { theme: Settings["theme"]; brand: string; title: string; note?: string }) {
  const font = await readFile(join(process.cwd(), "src/assets/Anton-Regular.ttf"));
  const logo = `data:image/png;base64,${(await readFile(join(process.cwd(), "src/assets/logo.png"))).toString("base64")}`;
  const longestWord = Math.max(...title.split(/\s+/).map((w) => w.length));
  const size = Math.min(title.length > 26 ? 100 : title.length > 14 ? 124 : 140, Math.floor(1700 / longestWord));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: theme.ink, color: theme.bone, fontFamily: "Anton", position: "relative" }}>
        <svg width="640" height="640" viewBox="0 0 400 400" style={{ position: "absolute", right: -70, top: -5 }}>
          <path d="M32 288 A172 172 0 1 1 353 121 Z" transform="translate(-8 -7)" fill={theme.accent} />
          <path d="M32 288 A172 172 0 0 0 353 121 Z" transform="translate(8 7)" fill={theme.accent} />
        </svg>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "44px 64px", width: "100%" }}>
          {brand === LOGO_NAME ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="" width={note ? 202 : 277} height={note ? 160 : 220} />
          ) : (
            <div style={{ display: "flex", fontSize: 44, letterSpacing: 2 }}>{brand.toUpperCase()}</div>
          )}
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: size, lineHeight: 1, maxWidth: 960 }}>{title.toUpperCase()}</div>
            {note && <div style={{ display: "flex", fontSize: 40, marginTop: 24 }}>{note}</div>}
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts: [{ name: "Anton", data: font, style: "normal", weight: 400 }] },
  );
}
