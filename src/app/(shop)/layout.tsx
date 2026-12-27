import { SITE_URL } from "@/lib/site-url";
import type { Metadata } from "next";
import { getStorefront } from "@/lib/data";
import { LOGO_URL } from "@/lib/logo";
import type { Settings } from "@/lib/types";
import { AnnouncementBar } from "@/components/announcement-bar";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { CartDrawer } from "@/components/cart-drawer";
import { NewsletterPopup } from "@/components/newsletter";
import { StoreProvider, type ShopData } from "@/components/store-provider";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getStorefront();
  const { store } = settings;
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${store.name} — ${store.tagline}`, template: `%s · ${store.name}` },
    description: store.description,
    openGraph: { siteName: store.name, type: "website", locale: "en_IN" },
    twitter: { card: "summary_large_image" },
    icons: store.logo && store.logo !== LOGO_URL ? { icon: store.logo } : undefined, // the built-in logo has its own icon.svg
  };
}

const HEX = /^#[0-9a-f]{6}$/i;
function themeCss(t: Settings["theme"]) {
  const map: Record<string, string> = { acid: t.accent, ember: t.ember, ink: t.ink, panel: t.panel, line: t.line, bone: t.bone, muted: t.muted, tile: t.tile };
  return `:root{${Object.entries(map)
    .filter(([, v]) => HEX.test(v))
    .map(([k, v]) => `--color-${k}:${v};`)
    .join("")}}`;
}

export default async function ShopLayout({ children }: LayoutProps<"/">) {
  const sf = await getStorefront();
  const { settings } = sf;
  const shop: ShopData = {
    // descriptions aren't needed in the browser — keep the payload small
    products: sf.products.map((p) => ({ ...p, description: "", details: [] })),
    categories: sf.categories,
    drops: sf.drops,
    publicCoupons: sf.publicCoupons,
    ratings: sf.ratings,
    settings: { store: settings.store, commerce: settings.commerce, popup: settings.popup, contact: settings.contact, navigation: settings.navigation },
  };

  return (
    <StoreProvider value={shop}>
      <style>{themeCss(settings.theme)}</style>
      <div className="flex min-h-dvh flex-col bg-ink text-bone">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded focus:bg-acid focus:px-4 focus:py-2 focus:text-ink">
          Skip to content
        </a>
        <AnnouncementBar items={settings.announcements} />
        <Header />
        <main id="main" className="flex-1 overflow-x-clip">{children}</main>
        <Footer sf={sf} />
        <CartDrawer />
        <NewsletterPopup />
      </div>
    </StoreProvider>
  );
}
