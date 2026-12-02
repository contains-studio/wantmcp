/**
 * Open Graph share images, rendered on the Worker with Satori + resvg (WASM) via @cf-wasm/og.
 * No headless browser. 1200x630 PNG in the site's identity.
 *
 *   /og/home.png       the home page card
 *   /og/l/{id}.png     a list card: title, owner, item count, cheapest current price
 *
 * Responses are cached in the Workers Cache API. Any error falls back to the static
 * /og.png (a saved render of the home card).
 */
import { CAMPING_LIST_EXAMPLE } from "../app/content/camping-list";
import { ownersText } from "../app/lib/owners";
import { cache, CustomFont, ImageResponse } from "@cf-wasm/og/workerd";
import inter300 from "@fontsource/inter/files/inter-latin-300-normal.woff?inline";
import inter400 from "@fontsource/inter/files/inter-latin-400-normal.woff?inline";
import inter500 from "@fontsource/inter/files/inter-latin-500-normal.woff?inline";
import inter600 from "@fontsource/inter/files/inter-latin-600-normal.woff?inline";
import bricolage800 from "@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-800-normal.woff?inline";
import tentSticker from "../public/stickers/camping-tent.svg?raw";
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
import type { ListDetail } from "../app/lib/types";
import { resolveLook } from "../app/themes/catalogue.server";
import { lookColors } from "../app/themes/view";
import { SITE } from "../app/themes/site";
import { PERSONA_GROUPS } from "../app/lib/personas";
import { personaBySlug } from "../app/lib/personas.server";

/** The site's light palette (app/themes/site.ts): soft neutrals, near-black ink, the one accent for the mark. */
const C = SITE.light;

const TAG_SVG =
  "data:image/svg+xml;base64," +
  btoa(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h9.36a2.5 2.5 0 0 1 1.77.73l10.6 10.6a2.5 2.5 0 0 1 0 3.54l-9.36 9.36a2.5 2.5 0 0 1-3.54 0L4.73 17.63A2.5 2.5 0 0 1 4 15.86Z" fill="${C.want}"/><path d="M10.4 8.2c.9 0 1.6.6 1.9 1.3.3-.7 1-1.3 1.9-1.3 1.2 0 2 .9 2 2.1 0 1.9-2.4 3.3-3.9 4.4-1.5-1.1-3.9-2.5-3.9-4.4 0-1.2.8-2.1 2-2.1Z" fill="#fff"/></svg>`,
  );

const svgUrl = (svg: string) => "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));

/** The share card's curated partner marks. Ratios and optical sizes preserve each vendor's artwork. */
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

function MarkRow({ size }: { size: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 22, height: size + 16 }}>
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

const fonts = (home: boolean) => [
  ...(home ? [new CustomFont("Bricolage", dataUrlToBuffer(bricolage800), { weight: 800 })] : []),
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

function Frame({ children, colors = C, motif = null }: { children: React.ReactNode; colors?: Colors; motif?: string | null }) {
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
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <img src={TAG_SVG} width={48} height={48} />
        <div style={{ display: "flex", fontSize: 32, fontWeight: 600, letterSpacing: -0.6 }}>The Want MCP</div>
      </div>
      {children}
    </div>
  );
}

const FORMATS = [
  { label: "To buy", art: svgUrl(cartSticker), paper: "#ffe1a1", tilt: -3 },
  { label: "To get done", art: svgUrl(taskSticker), paper: "#c2ead8", tilt: 2 },
  { label: "To research", art: svgUrl(researchSticker), paper: "#ffd4df", tilt: -2 },
];

const DOT_GRID = svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="510" height="465"><defs><pattern id="grid" width="19" height="19" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r="1.4" fill="#b6a5c9"/></pattern></defs><rect width="510" height="465" fill="url(#grid)"/></svg>');

function CampingNotebook() {
  return (
    <div style={{ display: "flex", position: "absolute", top: 99, right: 47, width: 438, height: 225, flexDirection: "column",
      padding: "25px 20px 20px 42px", transform: "rotate(-4deg)", background: "#fff8df", border: "2px solid #443548",
      borderRadius: "9px 16px 16px 9px", boxShadow: "4px 6px 0 #efadbf, 6px 8px 0 #443548", color: "#35293c" }}>
      <div style={{ position: "absolute", top: 0, bottom: 0, left: 23, width: 2, background: "#e6a2b7" }} />
      {[33, 71, 109, 147, 185].map((top) => (
        <div key={top} style={{ position: "absolute", left: -12, top, width: 25, height: 8, borderRadius: 6, background: "#e0d7db", border: "1.5px solid #443548" }} />
      ))}
      <img src={svgUrl(tentSticker)} width={96} height={96} style={{ position: "absolute", right: 9, top: -47, transform: "rotate(7deg)" }} />
      <div style={{ display: "flex", fontFamily: "Bricolage", fontWeight: 800, fontSize: 33, letterSpacing: -1.4, marginBottom: 12 }}>Our camping list</div>
      {CAMPING_LIST_EXAMPLE.map(({ agent, result, tabColor }) => (
        <div key={agent} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", height: 40, borderBottom: "1px solid #d3d2d7", fontSize: 22, fontWeight: 500 }}>
          <span>{result}</span>
          <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 107, height: 30, borderRadius: "3px 7px 7px 3px", background: tabColor, color: "#30242b", fontSize: 18, fontWeight: 600 }}>{agent}</span>
        </div>
      ))}
    </div>
  );
}

/** Keep the headline and example above the bottom fifth, where some clients overlay the link title. */
function HomeCard() {
  return (
    <div style={{ display: "flex", flexDirection: "column", width: "100%", height: "100%", background: C.paper, color: C.ink, padding: "28px 40px 34px", fontFamily: "Inter" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 12px", height: 64, marginBottom: 22 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: "Bricolage", fontWeight: 800, fontSize: 39, letterSpacing: -2.1 }}>
          <img src={TAG_SVG} width={52} height={52} />The Want MCP
        </div>
        <MarkRow size={33} />
      </div>
      <div style={{ display: "flex", position: "relative", flex: 1, flexDirection: "column", justifyContent: "center", paddingLeft: 48, background: "#dfd0fa", borderRadius: 29, border: "2px solid #614b62", overflow: "hidden" }}>
        <img src={DOT_GRID} width={510} height={465} style={{ position: "absolute", top: 0, right: 0 }} />
        <div style={{ display: "flex", flexDirection: "column", fontFamily: "Bricolage", fontWeight: 800, fontSize: 84, lineHeight: .95, letterSpacing: -4.7 }}>
          <span>The todo list</span><span>for Agents</span><span>&amp; Humans.</span>
        </div>
        <div style={{ display: "flex", gap: 10, marginTop: 26 }}>
          {FORMATS.map(({ label, art, paper, tilt }) => (
            <div key={label} style={{ display: "flex", alignItems: "center", gap: 4, height: 42, padding: "0 10px 0 5px", borderRadius: 12, border: "3px solid #fffdf7", background: paper, transform: `rotate(${tilt}deg)`, fontSize: 19, fontFamily: "Bricolage", fontWeight: 800, letterSpacing: -.6 }}>
              <img src={art} width={32} height={32} />{label}
            </div>
          ))}
        </div>
        <CampingNotebook />
      </div>
    </div>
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
  const wanted = list.items.filter((i) => !i.purchase).length;
  const title = list.title.length > 70 ? list.title.slice(0, 69) + "…" : list.title;
  const titleSize = title.length > 40 ? 64 : 84;

  return (
    <Frame colors={C} motif={motif}>
      <div style={{ display: "flex", marginTop: 56, fontSize: 22, color: C.ink3, fontWeight: 500, letterSpacing: 2 }}>
        A WANT LIST BY {ownersText(list).toUpperCase()}
      </div>
      <div style={{ display: "flex", marginTop: 16, fontSize: titleSize, fontWeight: 600, lineHeight: 1.06, letterSpacing: -2.2, maxWidth: 1000 }}>
        {title}
      </div>
      <div style={{ display: "flex", marginTop: "auto", alignItems: "flex-end", justifyContent: "space-between" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, fontSize: 28, color: C.ink2, fontWeight: 400 }}>
          <span>
            {wanted} {wanted === 1 ? "thing" : "things"} wanted
          </span>
          <span>
            {listed.length} {listed.length === 1 ? "product" : "products"} found by agents
          </span>
          <span style={{ marginTop: 18, fontSize: 24, color: C.ink3, fontWeight: 500 }}>wantmcp.com</span>
        </div>
        {cheapest && (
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

const PATH = /^\/og\/(home|l\/([A-Za-z0-9_-]{1,64})|for\/([a-z0-9-]{1,64})|explorations\/([a-z0-9-]{1,64}))\.png$/;

/** Explorations (interactive essays): the card says what it is and its title. */
const EXPLORATION_CARDS: Record<string, string> = { "redesigning-the-looks": "Redesigning the looks" };

export function isOgPath(pathname: string) {
  return PATH.test(pathname);
}

export async function handleOg(request: Request, ctx: ExecutionContext): Promise<Response> {
  const url = new URL(request.url);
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
    const m = PATH.exec(url.pathname)!;
    let element: React.ReactElement;
    if (m[1] === "home") {
      element = <HomeCard />;
    } else if (m[4]) {
      const title = EXPLORATION_CARDS[m[4]];
      if (!title) throw new Error("no such page");
      element = <PersonaCard eyebrow="An interactive essay" title={title} foot="Explorations: how The Want MCP is made" />;
    } else if (m[3]) {
      const persona = personaBySlug(m[3]);
      if (!persona) throw new Error("no such page");
      element = <PersonaCard eyebrow={PERSONA_GROUPS[persona.group]} title={persona.h1} />;
    } else {
      // Always anonymous: a private list is not_found here, so it falls back to the generic image.
      const list = await api<ListDetail>(request, `/lists/${encodeURIComponent(m[2])}`, { anonymous: true });
      if (list.visibility === "private") throw new Error("private list");
      element = <ListCard list={list} />;
    }
    const image = await ImageResponse.async(element, { width: 1200, height: 630, fonts: fonts(m[1] === "home") });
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
