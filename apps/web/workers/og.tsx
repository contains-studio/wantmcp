/**
 * Open Graph share images, rendered on the Worker with Satori + resvg (WASM) via @cf-wasm/og.
 * No headless browser. 1200x630 PNG in the site's identity.
 *
 *   /og/home.png       the home page card
 *   /og/l/{id}.png     a list card: title, owner, item count, cheapest current price
 *   /og/t/{id}.png     a shared theme, in its own colors (only while account themes are on)
 *   /og/u/{name}.png   a public profile (same)
 *
 * Responses are cached in the Workers Cache API. Any error falls back to the static
 * /og.png (a saved render of the home card).
 */
import mark from "../../../assets/handshake.svg?raw";
import { formatOf } from "../app/lib/formats";
import { DIRECTORY } from "../app/lib/sharing.server";
import { appId } from "../app/lib/share-paths";
import { pairFromSlug, PAIRS } from "../app/lib/pair-pages.server";
import { GUIDES, HUB } from "../app/lib/sharing-guides.server";
import { ownersText } from "../app/lib/owners";
import { cache, CustomFont, ImageResponse } from "@cf-wasm/og/workerd";
import inter300 from "@fontsource/inter/files/inter-latin-300-normal.woff?inline";
import inter400 from "@fontsource/inter/files/inter-latin-400-normal.woff?inline";
import inter500 from "@fontsource/inter/files/inter-latin-500-normal.woff?inline";
import inter600 from "@fontsource/inter/files/inter-latin-600-normal.woff?inline";
import cartSticker from "../public/stickers/shopping-lists.svg?raw";
import taskSticker from "../public/stickers/task-lists.svg?raw";
import researchSticker from "../public/stickers/research-lists.svg?raw";
import openaiSvg from "../public/brands/openai-blossom-on-light.svg?raw";
import claudeSparkSvg from "../public/brands/claude-spark.svg?raw";
import grokBotSvg from "../public/brands/grok-bot-on-light.svg?raw";
// Drawn from public/brands by scripts/make-og-art.mjs: resvg cannot render Muse's and Gemini's files as SVG, and
// OpenClaw's file holds its mark beside lettering.
import musePng from "./og-art/muse-mark.png?inline";
import geminiPng from "./og-art/gemini-sparkle.png?inline";
import openclawPng from "./og-art/openclaw-mark.png?inline";
import hermesPng from "./og-art/hermes-agent.png?inline";
import instinctPng from "./og-art/instinct.png?inline";
import { api } from "../app/lib/api.server";
import { formatMoney } from "../app/lib/format";
import type { ListDetail, PublicTheme, ThemeColors, ThemeDoc } from "../app/lib/types";
import { publicProfile, publicTheme, type PublicProfile } from "../app/lib/theme-data";
import { resolveLook } from "../app/themes/catalogue.server";
import { lookColors } from "../app/themes/view";
import { SITE } from "../app/themes/site";
import { PERSONA_GROUPS } from "../app/lib/personas";
import { personaBySlug } from "../app/lib/personas.server";

/** The site's light palette (app/themes/site.ts): soft neutrals, near-black ink, the one accent for the mark. */
const C = SITE.light;

const svgUrl = (svg: string) => "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));

/**
 * The marks on the home card, in order, without lettering (owner, 25 Nov 2026: "remove claude openclaw and
 * cursor lettering and just make the logo marks bigger", then "instead of cursor and grok in these images use
 * Hermes icon and Instinct Icon"). This is the owner's own selection for the share image, so it is a list of
 * its own rather than the site's "Works with" row: Hermes Agent and Instinct are not on that row or on the
 * connect page. `ratio` is width over height; `card` gives a white app icon an edge so it shows on the light card.
 */
const CARD_MARKS: Array<{ id: string; art: string; ratio: number; scale?: number; card?: boolean }> = [
  { id: "chatgpt", art: svgUrl(openaiSvg.replace('viewBox="0 0 716 716"', 'viewBox="170 170 376 376"')), ratio: 1, scale: 1.04 },
  { id: "claude", art: svgUrl(claudeSparkSvg), ratio: 1 },
  { id: "grok-bot", art: svgUrl(grokBotSvg), ratio: 1, scale: 0.96 },
  { id: "muse", art: musePng, ratio: 1, scale: 1.22 },
  { id: "openclaw", art: openclawPng, ratio: 255 / 243, scale: 1.04 },
  { id: "hermes-agent", art: hermesPng, ratio: 1, scale: 0.98 },
  { id: "instinct", art: instinctPng, ratio: 1, scale: 0.98, card: true },
  { id: "gemini", art: geminiPng, ratio: 1, scale: 1.04 },
];

/** One row of marks across the top of the card, where the product's own lockup used to be. */
function MarkRow({ size = 80 }: { size?: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: size + 16 }}>
      {CARD_MARKS.map((m) => {
        const h = Math.round(size * (m.scale ?? 1));
        const w = Math.round(h * m.ratio);
        return m.card ? (
          <div key={m.id} style={{ display: "flex", width: w, height: h, borderRadius: Math.round(h * 0.275), boxShadow: `0 0 0 1.5px ${C.line}, 0 4px 14px rgba(0,0,0,0.10)` }}>
            <img src={m.art} width={w} height={h} />
          </div>
        ) : (
          <img key={m.id} src={m.art} width={w} height={h} />
        );
      })}
    </div>
  );
}

function dataUrlToBuffer(dataUrl: string): ArrayBuffer {
  const b64 = dataUrl.slice(dataUrl.indexOf(",") + 1);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out.buffer;
}

const fonts = () => [
  new CustomFont("Inter", dataUrlToBuffer(inter300), { weight: 300 }),
  new CustomFont("Inter", dataUrlToBuffer(inter400), { weight: 400 }),
  new CustomFont("Inter", dataUrlToBuffer(inter500), { weight: 500 }),
  new CustomFont("Inter", dataUrlToBuffer(inter600), { weight: 600 }),
];

type Colors = typeof C;

/** The share card takes the look's palette (light, unless the look is always dark) and the occasion's art. */
function themeColors(slug: string | null | undefined): { colors: Colors; motif: string | null } {
  const { template, occasion } = resolveLook(slug);
  if (!occasion) return { colors: C, motif: null };
  const p = lookColors(template, occasion, "light").palette;
  const colors: Colors = p;
  const motif = occasion?.art ? "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(occasion.art))) : null;
  return { colors, motif };
}

function Frame({ children, colors = C, motif = null, brand = true }: { children: React.ReactNode; colors?: Colors; motif?: string | null; brand?: boolean }) {
  const C = colors;
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: C.paper,
        padding: "64px 72px",
        fontFamily: "Inter",
        color: C.ink,
        position: "relative",
      }}
    >
      {/* the occasion's motif, if the look has one; no glows or washes */}
      {motif && <img src={motif} width={560} height={420} style={{ position: "absolute", right: 0, top: 10 }} />}
      {brand && (
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <img src={svgUrl(mark)} width={48} height={48} />
          <div style={{ display: "flex", fontSize: 32, fontWeight: 600, letterSpacing: -0.6 }}>ShareList</div>
        </div>
      )}
      {children}
    </div>
  );
}

/** Keep the lockup, tagline and stickers clear of the bottom strip covered by some previews. */
const STICKERS = [
  // The home page's three (owner, 29 Nov 2026): To buy, To get done, To research.
  { text: "TO BUY", color: "#ffe1a1", art: svgUrl(cartSticker) },
  { text: "TO GET DONE", color: "#c2ead8", art: svgUrl(taskSticker) },
  { text: "TO RESEARCH", color: "#ffd4df", art: svgUrl(researchSticker) },
];

function HomeCard() {
  return (
    <Frame brand={false}>
      {/* Everything sits in the top four fifths: X lays the link's title over the bottom edge of the image, and
          other apps crop it (owner's screenshot, 25 Nov 2026: the last line was covered). */}
      <div style={{ display: "flex", flexDirection: "column", marginTop: -8 }}>
        <MarkRow size={54} />
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 24, marginTop: 32 }}>
          <img src={svgUrl(mark)} width={96} height={96} />
          <span style={{ fontSize: 112, fontWeight: 600, letterSpacing: -6, lineHeight: 1 }}>ShareList</span>
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 12, fontSize: 46, fontWeight: 500, letterSpacing: -1.5, lineHeight: 1.15 }}>
          One list for you, your friends and AI.
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 20, marginTop: 30 }}>
          {STICKERS.map((k) => (
            <div
              key={k.text}
              style={{
                display: "flex",
                background: k.color,
                alignItems: "center",
                gap: 10,
                color: C.ink,
                fontSize: 32,
                whiteSpace: "nowrap",
                fontWeight: 600,
                letterSpacing: 0.5,
                lineHeight: 1,
                padding: "12px 18px",
                borderRadius: 22,
                border: "6px solid #ffffff",
                boxShadow: "0 8px 20px rgba(0,0,0,0.16), 0 2px 5px rgba(0,0,0,0.12)",
              }}
            >
              <img src={k.art} width={58} height={58} />
              {k.text}
            </div>
          ))}
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 26, fontSize: 32, color: C.ink2, fontWeight: 500, letterSpacing: -0.6 }}>
          sharelist.app
        </div>
      </div>
    </Frame>
  );
}

function ListCard({ list }: { list: ListDetail }) {
  const { colors: C, motif } = themeColors(list.theme);
  const listed = list.items.flatMap((it) => (it.purchase ? [] : it.entries.filter((e) => e.status === "listed")));
  const priced = listed.filter((e) => e.current_price);
  const currency = priced[0]?.current_price?.currency;
  const sameCurrency = priced.filter((e) => e.current_price!.currency === currency);
  const cheapest = sameCurrency.length
    ? sameCurrency.reduce((a, b) => (Number(b.current_price!.price) < Number(a.current_price!.price) ? b : a))
    : null;
  const format = formatOf(list);
  const [kind, item, entry] = format === "tasks" ? ["Task list", "task", "update"]
    : format === "research" ? ["Research list", "question", "answer"] : ["Shopping list", "item", "product"];
  const count = list.items.length;
  const contributions = list.items.flatMap((i) => i.entries).filter((e) => e.status === "listed" && e.kind !== "guide").length;
  const title = list.title.length > 70 ? list.title.slice(0, 69) + "…" : list.title;
  const titleSize = title.length > 40 ? 64 : 84;

  return (
    <Frame colors={C} motif={motif}>
      <div style={{ display: "flex", marginTop: 56, fontSize: 22, color: C.ink3, fontWeight: 500, letterSpacing: 2 }}>
        {kind.toUpperCase()} BY {ownersText(list).toUpperCase()}
      </div>
      <div style={{ display: "flex", marginTop: 16, fontSize: titleSize, fontWeight: 600, lineHeight: 1.06, letterSpacing: -2.2, maxWidth: 1000 }}>
        {title}
      </div>
      <div style={{ display: "flex", marginTop: "auto", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 28, color: C.ink2, fontWeight: 400 }}>
          <span>
            {count} {item}{count === 1 ? "" : "s"}
          </span>
          <span>
            {contributions} {entry}{contributions === 1 ? "" : "s"}
          </span>
          <span style={{ marginTop: 18, fontSize: 24, color: C.ink3, fontWeight: 500 }}>sharelist.app</span>
        </div>
        {format === "shopping" && cheapest && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "flex-end",
              background: C.card,
              borderRadius: 18,
              boxShadow: "0 1px 2px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.06)",
              padding: "20px 28px",
            }}
          >
            <span style={{ fontSize: 20, color: C.ink3, fontWeight: 500, letterSpacing: 2 }}>PRICES FROM</span>
            <span style={{ fontSize: 68, fontWeight: 400, letterSpacing: -2, lineHeight: 1.1 }}>
              {formatMoney(cheapest.current_price!.price, cheapest.current_price!.currency)}
            </span>
          </div>
        )}
      </div>
    </Frame>
  );
}

/** A /for page: its group and heading, in the home card's type. */
function PersonaCard({ eyebrow, title, foot = "Sample lists to buy, to get done and to research" }: { eyebrow: string; title: string; foot?: string }) {
  const size = title.length > 44 ? 64 : 76;
  return (
    <Frame>
      <div style={{ display: "flex", marginTop: 56, fontSize: 26, color: C.ink3, fontWeight: 500 }}>{eyebrow}</div>
      <div style={{ display: "flex", marginTop: 14, fontSize: size, fontWeight: 600, lineHeight: 1.06, letterSpacing: -2.2, maxWidth: 1040 }}>{title}</div>
      <div style={{ display: "flex", marginTop: "auto", fontSize: 24, color: C.ink3, fontWeight: 500 }}>{foot}</div>
    </Frame>
  );
}

/** What a theme's own card needs of it: Colors keeps the site's names. */
const colorsOf = (doc: ThemeDoc | undefined): Colors => {
  const c = doc?.colors.light;
  return c ? { ...C, paper: c.paper, card: c.card, sunk: c.sunk, ink: c.ink, ink2: c.ink_2, ink3: c.ink_3, line: c.line, want: c.accent, wantInk: c.on_accent, wantSoft: c.accent_soft } : C;
};

/** One mode of a theme as a small page: a heading, a row and a button. */
function MiniPage({ c, radius }: { c: ThemeColors; radius: number }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: 250, height: 400, padding: 26, gap: 18, background: c.paper, color: c.ink, border: `2px solid ${c.line_strong}`, borderRadius: radius }}>
      <div style={{ display: "flex", fontSize: 48, fontWeight: 600, letterSpacing: -1.5, lineHeight: 1 }}>Aa</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 12, padding: 18, background: c.card, border: `2px solid ${c.line}`, borderRadius: Math.round(radius / 2) }}>
        <div style={{ display: "flex", width: 150, height: 12, borderRadius: 6, background: c.ink }} />
        <div style={{ display: "flex", width: 110, height: 12, borderRadius: 6, background: c.ink_2 }} />
        <div style={{ display: "flex", width: 130, height: 12, borderRadius: 6, background: c.ink_3 }} />
      </div>
      <div style={{ display: "flex", width: 110, height: 46, borderRadius: 12, background: c.accent, alignItems: "center", justifyContent: "center", color: c.on_accent, fontSize: 22, fontWeight: 600 }}>Add it</div>
      <div style={{ display: "flex", marginTop: "auto", gap: 8 }}>
        {[c.accent, c.accent_soft, c.sunk, c.line_strong].map((x, i) => (
          <div key={i} style={{ display: "flex", width: 34, height: 34, borderRadius: 17, background: x, border: `2px solid ${c.line_strong}` }} />
        ))}
      </div>
    </div>
  );
}

const cut = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1)}…` : s);

/** A shared theme: its name and who made it, on its own paper, with both of its modes. */
function ThemeCard({ theme }: { theme: PublicTheme }) {
  const C = colorsOf(theme.doc);
  const radius = { sharp: 6, soft: 24, round: 40 }[theme.doc.shape.radius];
  const { handle, display_name } = theme.author;
  const display = display_name === handle ? null : display_name;
  const line = { display: "block", width: 480, fontSize: 28, fontWeight: 400, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" } as const;
  return (
    <Frame colors={C}>
      <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 480 }}>
          <div style={{ display: "flex", fontSize: 26, color: C.ink3, fontWeight: 500 }}>A theme for your ShareList</div>
          <div style={{ display: "flex", marginTop: 14, fontSize: theme.name.length > 18 ? 60 : 80, fontWeight: 600, lineHeight: 1.06, letterSpacing: -2.2, wordBreak: "break-word" }}>{theme.name}</div>
          {/* The username has a line to itself, and ends in "…" where the column does instead of running under the previews. */}
          {display && <div style={{ ...line, marginTop: 22, color: C.ink2 }}>{`by ${display}`}</div>}
          <div style={{ ...line, marginTop: display ? 4 : 22, color: display ? C.ink3 : C.ink2 }}>{display ? handle : `by ${handle}`}</div>
          <div style={{ display: "flex", marginTop: 18, fontSize: 24, color: C.ink3, fontWeight: 500 }}>sharelist.app</div>
        </div>
        <div style={{ display: "flex", gap: 24 }}>
          <MiniPage c={theme.doc.colors.light} radius={radius} />
          <MiniPage c={theme.doc.colors.dark} radius={radius} />
        </div>
      </div>
    </Frame>
  );
}

/** A public profile, in the colors of its newest theme. */
function ProfileCard({ profile }: { profile: PublicProfile }) {
  const C = colorsOf(profile.themes[0]?.doc);
  const name = profile.display_name ?? profile.handle;
  const facts = [profile.themes.length ? `${profile.themes.length} ${profile.themes.length === 1 ? "theme" : "themes"}` : "", profile.lists.length ? `${profile.lists.length} ${profile.lists.length === 1 ? "list" : "lists"}` : ""].filter(Boolean).join(" · ");
  return (
    <Frame colors={C}>
      <div style={{ display: "flex", marginTop: 56, fontSize: 28, color: C.ink3, fontWeight: 500 }}>{profile.handle}</div>
      <div style={{ display: "flex", marginTop: 10, fontSize: name.length > 20 ? 64 : 88, fontWeight: 600, lineHeight: 1.06, letterSpacing: -2.2, maxWidth: 1040, wordBreak: "break-word" }}>{name}</div>
      {profile.about && <div style={{ display: "flex", marginTop: 20, fontSize: 30, lineHeight: 1.35, color: C.ink2, fontWeight: 400, maxWidth: 980 }}>{cut(profile.about, 130)}</div>}
      <div style={{ display: "flex", marginTop: "auto", alignItems: "baseline", justifyContent: "space-between", fontSize: 26, color: C.want, fontWeight: 600 }}>
        <span>{facts}</span>
        <span style={{ fontSize: 24, color: C.ink3, fontWeight: 500 }}>sharelist.app</span>
      </div>
    </Frame>
  );
}

const THEME_PATH = /^\/og\/(?:t\/(thm_[A-Za-z0-9_-]{1,64})|u\/([a-z0-9][a-z0-9-]{2,39}))\.png$/;
const PATH = /^\/og\/(home|l\/([A-Za-z0-9_-]{1,64})|for\/([a-z0-9-]{1,64})|explorations\/([a-z0-9-]{1,64})|share(?:\/([a-z0-9-]{1,64}))?)\.png$/;

/** Explorations (interactive essays): the card says what it is and its title. */
const EXPLORATION_CARDS: Record<string, string> = { "redesigning-the-looks": "Redesigning the looks" };

/** `themes`: account themes and profiles are switched on. Off, their cards are 404s like their pages. */
export function isOgPath(pathname: string, themes = false) {
  return PATH.test(pathname) || (themes && THEME_PATH.test(pathname));
}

export async function handleOg(request: Request, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
  // An old saved card URL can still be requested with its original version.
  url.searchParams.set("brand", url.pathname.startsWith("/og/share/") ? "sharelist-3" : "sharelist-2");
  const cacheKey = new Request(url.toString(), { method: "GET" });
  const edge = (caches as unknown as { default: Cache }).default;
  try {
    const hit = await edge.match(cacheKey);
    if (hit) return hit;
  } catch {
    // Cache API unavailable (some local setups); render anyway.
  }

  try {
    cache.setExecutionContext(ctx);
    const shared = THEME_PATH.exec(url.pathname);
    const m = PATH.exec(url.pathname) ?? [];
    let element: React.ReactElement;
    if (shared) {
      // Always anonymous, and only values themeDoc() has checked are drawn.
      const theme = shared[1] ? publicTheme(await api<unknown>(request, `/themes/${shared[1]}`, { anonymous: true })) : null;
      const profile = shared[2] ? publicProfile(await api<unknown>(request, `/users/${shared[2]}`, { anonymous: true })) : null;
      if (theme) element = <ThemeCard theme={theme} />;
      else if (profile) element = <ProfileCard profile={profile} />;
      else throw new Error("nothing to draw");
    } else if (m[1] === "home") {
      element = <HomeCard />;
    } else if (m[5] === "pairs") {
      element = <PersonaCard eyebrow="Sharing guides" title="Share lists between AI agents" foot={`${PAIRS.length} agent pairs for you and your friends`} />;
    } else if (m[5] && pairFromSlug(m[5])) {
      const pair = pairFromSlug(m[5])!;
      element = <PersonaCard eyebrow="App pairs" title={pair.title} foot={pair.manual.length ? pair.summary : "On your own or with a friend"} />;
    } else if (m[1] === "share" || m[5]) {
      const app = DIRECTORY.find((a) => a.id === appId(m[5]));
      if (m[5] && !app) throw new Error("no such guide");
      const page = app ? GUIDES[app.id] : HUB;
      element = <PersonaCard eyebrow="Sharing guides" title={page.title} foot={app?.status ?? "Friends and AI agents"} />;
    } else if (m[4]) {
      const title = EXPLORATION_CARDS[m[4]];
      if (!title) throw new Error("no such page");
      element = <PersonaCard eyebrow="An interactive essay" title={title} foot="Explorations: how ShareList is made" />;
    } else if (m[3]) {
      const persona = personaBySlug(m[3] === "the-want-mcp-vs-todoist" ? "sharelist-vs-todoist" : m[3]);
      if (!persona) throw new Error("no such page");
      element = <PersonaCard eyebrow={PERSONA_GROUPS[persona.group]} title={persona.h1} foot={persona.howTo ? persona.card : undefined} />;
    } else {
      // Always anonymous: a private list is not_found here, so it falls back to the generic image.
      const list = await api<ListDetail>(request, `/lists/${encodeURIComponent(m[2])}`, { anonymous: true });
      if (list.visibility === "private") throw new Error("private list");
      element = <ListCard list={list} />;
    }
    const image = await ImageResponse.async(element, { width: 1200, height: 630, fonts: fonts() });
    const res = new Response(image.body, {
      status: 200,
      headers: {
        "content-type": "image/png",
        // The page links include ?v=<updated_at>, so a list change produces a new URL. Kept short
        // so a list switched to private stops being shown from any cache within minutes.
        "cache-control": "public, max-age=300, s-maxage=300",
      },
    });
    try {
      ctx.waitUntil(edge.put(cacheKey, res.clone()));
    } catch {
      // ignore cache failures
    }
    return res;
  } catch (err) {
    console.error("OG image failed", url.pathname, err);
    return new Response(null, { status: 302, headers: { location: "/og.png", "cache-control": "no-store" } });
  }
}
