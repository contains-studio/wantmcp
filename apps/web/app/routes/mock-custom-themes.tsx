/**
 * MOCK (custom-themes, phase 1, not linked from anywhere): three ways a person could make their own color theme, on a
 * real list in two layouts. /mock/custom-themes?a=a|b|c&layout=sheet|board&preset=…&accent=…&tint=…&card=…&font=…
 * Every choice is a GET form, so it works before JavaScript too; with JavaScript a tap applies at once.
 */
import { Form, Link, useSubmit } from "react-router";
import type { Route } from "./+types/mock-custom-themes";
import { ListView } from "~/components/ListView";
import { siteOrigin } from "~/lib/config.server";
import { getThemeView, occasionViews } from "~/themes/catalogue.server";
import { customView, derive, FONT_PAIRS, isHex, PRESETS, SWATCHES, type Seed } from "~/themes/custom";
import { sampleList } from "~/themes/sample.server";

type Approach = "a" | "b" | "c";

export function loader({ request }: Route.LoaderArgs) {
  const q = new URL(request.url).searchParams;
  const a = (["a", "b", "c"].includes(q.get("a") ?? "") ? q.get("a") : "a") as Approach;
  const layout = q.get("layout") === "board" ? "board" : "sheet";
  const format = layout === "board" ? "tasks" : "shopping";
  const preset = PRESETS.find((p) => p.slug === q.get("preset")) ?? PRESETS[0];
  // A checked swatch and the wheel both send "accent"; the one that moved from the last accent ("was") is the pick.
  const picks = q.getAll("accent").filter(isHex).map((c) => c.toLowerCase());
  const picked = picks.find((c) => c !== q.get("was")) ?? picks[0];
  const accent = picked ?? (a === "b" ? "#12a594" : "#c0582b");
  const tint = (["none", "soft", "rich"].includes(q.get("tint") ?? "") ? q.get("tint") : a === "b" ? "soft" : "rich") as Seed["tint"];
  const card = (["raised", "flat", "outline"].includes(q.get("card") ?? "") ? q.get("card") : "flat") as NonNullable<Seed["card"]>;
  const font = (q.get("font") ?? "") in FONT_PAIRS ? (q.get("font") as NonNullable<Seed["font"]>) : "classic";
  const seed: Seed = a === "a" ? preset.seed : a === "b" ? { accent, tint } : { accent, tint, card, font };
  const name = a === "a" ? preset.name : a === "b" ? "Your color" : "My theme";
  const theme = customView(getThemeView(layout, format), seed, name);
  const d = derive(seed);
  const sample = sampleList(Date.now(), format);
  // Each preset's tile shows its own two surfaces and accent, in dark and light.
  const presets = PRESETS.map((p) => {
    const x = derive(p.seed);
    return { slug: p.slug, name: p.name, font: p.seed.font ?? "modern", dark: { paper: x.dark.paper, card: x.dark.card, want: x.dark.want, ink: x.dark.ink }, light: { paper: x.light.paper, card: x.light.card, want: x.light.want, ink: x.light.ink } };
  });
  const occasions = occasionViews("sheet").slice(0, 6).map((o) => ({ slug: o.occasion!, name: o.name.split(" · ")[1], want: o.swatch.darkWant, paper: o.swatch.darkPaper }));
  return { a, layout, format, preset: preset.slug, accent, tint, card, font, theme, sample, presets, occasions, used: { light: d.light.want, dark: d.dark.want }, origin: siteOrigin(request) };
}

export function meta() {
  return [{ title: "Custom themes (mock) · The Want MCP" }, { name: "robots", content: "noindex" }];
}

export default function MockCustomThemes({ loaderData: L }: Route.ComponentProps) {
  const submit = useSubmit();
  const apply = (e: React.FormEvent<HTMLFormElement>) => submit(e.currentTarget, { replace: true, preventScrollReset: true });
  const tab = (a: Approach, label: string) => (
    <Link to={`?a=${a}&layout=${L.layout}`} replace preventScrollReset aria-current={L.a === a ? "page" : undefined} className={`btn btn-sm hit ${L.a === a ? "" : "btn-ghost"}`}>
      {label}
    </Link>
  );
  return (
    <div>
      <div className="wrap flex flex-wrap items-center gap-2 py-3 text-[0.9rem]">
        <nav aria-label="Proposal" className="flex gap-1">
          {tab("a", "A · Presets")}
          {tab("b", "B · Your color")}
          {tab("c", "C · My theme")}
        </nav>
      </div>

      <Form method="get" replace preventScrollReset onChange={apply} className="wrap grid gap-5 pb-6">
        <input type="hidden" name="a" value={L.a} />
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-[0.95rem] font-semibold">Pick a layout</legend>
          <div className="flex gap-2">
            {(["sheet", "board"] as const).map((l) => (
              <label key={l} className={`swatch-option ${L.layout === l ? "is-on" : ""}`} style={{ paddingLeft: "0.9rem" }}>
                <input className="swatch-input" type="radio" name="layout" value={l} defaultChecked={L.layout === l} />
                {l === "sheet" ? "Sheet" : "Board"}
              </label>
            ))}
          </div>
        </fieldset>

        {L.a === "a" && <Presets L={L} />}
        {L.a === "b" && <AccentPicker L={L} />}
        {L.a === "c" && <MyTheme L={L} />}
        <noscript>
          <button className="btn">Show</button>
        </noscript>
      </Form>

      <ListView
        list={L.sample.list}
        items={L.sample.items}
        suggestions={[]}
        comments={L.sample.comments}
        commentsCursor={null}
        prices={L.sample.prices}
        isWriter={false}
        role={null}
        origin={L.origin}
        theme={L.theme}
        preview
      />
    </div>
  );
}

type Data = Route.ComponentProps["loaderData"];

/** A. Twelve everyday themes beside the occasions: one tap. */
function Presets({ L }: { L: Data }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[0.95rem] font-semibold">Pick a theme</legend>
      <div className="grid grid-cols-3 gap-2">
        {L.presets.map((p) => (
          <label key={p.slug} className="mock-tile" data-on={L.preset === p.slug || undefined} style={{ ["--p" as string]: p.light.paper, ["--c" as string]: p.light.card, ["--w" as string]: p.light.want, ["--i" as string]: p.light.ink, ["--dp" as string]: p.dark.paper, ["--dc" as string]: p.dark.card, ["--dw" as string]: p.dark.want, ["--di" as string]: p.dark.ink }}>
            <input className="swatch-input" type="radio" name="preset" value={p.slug} defaultChecked={L.preset === p.slug} />
            <span className="mock-tile-pic" aria-hidden="true">
              <span className="mock-tile-card" />
              <span className="mock-tile-dot" />
            </span>
            <span className="mock-tile-name" style={{ fontFamily: `var(--mock-font-${p.font})` }}>{p.name}</span>
          </label>
        ))}
      </div>
      <p className="mt-3 text-[0.85rem] text-ink-3">Occasions</p>
      <div className="mt-1 flex flex-wrap gap-2">
        {L.occasions.map((o) => (
          <span key={o.slug} className="swatch-option">
            <span className="h-7 w-7 rounded-full" style={{ background: `linear-gradient(135deg, ${o.paper} 50%, ${o.want} 50%)`, boxShadow: "inset 0 0 0 1px var(--line-strong)" }} aria-hidden="true" />
            {o.name}
          </span>
        ))}
      </div>
    </fieldset>
  );
}

/** B. One color; the app makes the rest. */
function AccentPicker({ L }: { L: Data }) {
  return (
    <>
      <fieldset>
        <legend className="mb-2 text-[0.95rem] font-semibold">Pick a color</legend>
        <input type="hidden" name="was" value={L.accent} />
        <div className="flex flex-wrap gap-2">
          {SWATCHES.map((c) => (
            <label key={c} className="mock-dot" data-on={L.accent === c || undefined} style={{ background: c }}>
              <input className="swatch-input" type="radio" name="accent" value={c} defaultChecked={L.accent === c} aria-label={c} />
            </label>
          ))}
          <label className="mock-dot mock-wheel" data-on={!SWATCHES.includes(L.accent) || undefined} title="Any color">
            <input
              className="swatch-input"
              type="color"
              name="accent"
              defaultValue={L.accent}
              aria-label="Any color"
              onChange={(e) => e.currentTarget.form?.querySelectorAll<HTMLInputElement>('input[type="radio"][name="accent"]').forEach((r) => (r.checked = false))}
            />
          </label>
        </div>
      </fieldset>
      <Tint L={L} />
      <Adjusted L={L} />
    </>
  );
}

/** C. Color, background, cards and type, saved as "My theme" for every list. */
function MyTheme({ L }: { L: Data }) {
  return (
    <>
      <AccentPicker L={L} />
      <Segments name="card" legend="Cards" value={L.card} options={[["raised", "Raised"], ["flat", "Flat"], ["outline", "Outline"]]} />
      <Segments name="font" legend="Type" value={L.font} options={Object.entries(FONT_PAIRS).map(([k, f]) => [k, f.name])} font />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className="btn btn-want">Save as My theme</button>
        <span className="text-[0.85rem] text-ink-3">Then pick it on any list.</span>
      </div>
    </>
  );
}

function Tint({ L }: { L: Data }) {
  return <Segments name="tint" legend="Background" value={L.tint} options={[["none", "Plain"], ["soft", "Soft"], ["rich", "Rich"]]} />;
}

function Segments({ name, legend, value, options, font }: { name: string; legend: string; value: string; options: string[][]; font?: boolean }) {
  return (
    <fieldset>
      <legend className="mb-2 text-[0.95rem] font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, label]) => (
          <label key={v} className={`swatch-option ${value === v ? "is-on" : ""}`} style={{ paddingLeft: "0.9rem", fontFamily: font ? `var(--mock-font-${v})` : undefined }}>
            <input className="swatch-input" type="radio" name={name} value={v} defaultChecked={value === v} />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** What the app used, when it had to move the color to pass contrast. */
function Adjusted({ L }: { L: Data }) {
  const moved = L.used.dark !== L.accent || L.used.light !== L.accent;
  if (!moved) return null;
  return (
    <p className="flex items-center gap-2 text-[0.85rem] text-ink-3">
      <span className="h-5 w-5 rounded-full" style={{ background: L.accent }} aria-hidden="true" />→
      <span className="h-5 w-5 rounded-full" style={{ background: L.used.dark }} aria-hidden="true" />
      Adjusted so text on it stays readable.
    </p>
  );
}
