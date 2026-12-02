import { StickerHeading } from "~/components/Sticker";
/**
 * /templates/:slug: Live interactive preview for curated and custom templates,
 * plus inline management (rename, visibility, share link, delete) for the owner's custom templates.
 * Dark-gated behind `user?.routines?.blueprints === true`.
 */
import { useState } from "react";
import { data, Form, Link, redirect, useActionData, useNavigation } from "react-router";
import type { Route } from "./+types/template-preview";
import { CopyButton } from "~/components/CopyButton";
import { ListView, type ItemWithEntries } from "~/components/ListView";
import { HeadingBase } from "~/components/preview";
import { api, formError } from "~/lib/api.server";
import { getUser } from "~/lib/auth.server";
import { siteOrigin } from "~/lib/config.server";
import { fieldName } from "~/lib/fields";
import { FORMATS, formatInfo } from "~/lib/formats";
import { afterChange } from "~/lib/prg.server";
import { RoutineIcon, ROUTINE_KINDS } from "~/lib/routine-icons";
import { assertSameOrigin } from "~/lib/session.server";
import type { Field, FieldValue, ListSummary, ListVisibility, MiniappBlueprint } from "~/lib/types";
import { getThemeView } from "~/themes/catalogue.server";

const SLUG_RE = /^[a-z0-9_-]{1,64}$/;

export function headers() {
  return {
    "Cache-Control": "private, no-store",
    "X-Robots-Tag": "noindex",
  };
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: "Not found · The Want MCP" }, { name: "robots", content: "noindex" }];
  return [
    { title: `${loaderData.blueprint.name} · Templates · The Want MCP` },
    { name: "robots", content: "noindex" },
  ];
}

function buildPreviewData(
  bp: MiniappBlueprint,
  origin: string,
): { list: ListSummary & { fields?: Field[] }; items: ItemWithEntries[] } {
  const now = "2026-11-30T12:00:00Z";
  const fields: Field[] = bp.fields.map((f) => ({
    key: f.key,
    type: f.type,
    options: f.options ?? [],
    key_by: "person",
  }));

  const seeds =
    bp.seed_items && bp.seed_items.length > 0
      ? bp.seed_items
      : [0, 1].map((idx) => {
          const syntheticFields: Record<string, FieldValue> = {};
          for (const f of bp.fields) {
            if (f.type === "choice" && f.options?.length) {
              syntheticFields[f.key] = f.options[idx % f.options.length]!;
            } else if (f.type === "number") {
              syntheticFields[f.key] = (idx + 1) * 100;
            } else if (f.type === "date") {
              syntheticFields[f.key] = idx === 0 ? "2027-01-15" : "2027-02-01";
            } else if (f.type === "link") {
              syntheticFields[f.key] = "https://example.com/item";
            } else if (f.type === "text") {
              syntheticFields[f.key] = idx === 0 ? "Example note" : "Second note";
            }
          }
          const noun =
            bp.format === "shopping"
              ? idx === 0
                ? "First example item"
                : "Second example item"
              : bp.format === "research"
                ? idx === 0
                  ? "First example question"
                  : "Second example question"
                : idx === 0
                  ? "First example task"
                  : "Second example task";
          return {
            text: noun,
            details: "Preview item showing how this template's layout and fields work together.",
            fields: syntheticFields,
          };
        });

  const actor = { kind: "user" as const, handle: bp.owner_handle ?? "wantmcp" };
  const items: ItemWithEntries[] = seeds.map((seed, idx) => {
    const id = `itm_preview_${idx + 1}`;
    const fieldsBy = seed.fields
      ? Object.fromEntries(Object.keys(seed.fields).map((k) => [k, "person" as const]))
      : undefined;
    return {
      id,
      list_id: "lst_template_preview",
      url: `${origin}/templates/${encodeURIComponent(bp.slug)}#${id}`,
      text: seed.text,
      details: seed.details ?? "",
      due_at: null,
      status: "open",
      open_question: null,
      claimed_by: null,
      claimed_at: null,
      completion: null,
      created_by: actor,
      created_at: now,
      purchase: null,
      entry_counts: { listed: 0, suggested: 0 },
      comment_count: 0,
      entries: [],
      ...(seed.fields && Object.keys(seed.fields).length > 0 ? { fields: seed.fields, fields_by: fieldsBy } : {}),
    };
  });

  const list: ListSummary & { fields?: Field[] } = {
    id: "lst_template_preview",
    url: `${origin}/templates/${encodeURIComponent(bp.slug)}`,
    title: bp.name,
    description: bp.tagline,
    owner_handle: bp.owner_handle ?? "wantmcp",
    item_count: items.length,
    allow_outside_suggestions: false,
    theme: bp.theme,
    format: bp.format,
    visibility: bp.visibility ?? "public",
    created_at: now,
    updated_at: now,
    reactions: bp.reactions,
    group_by: bp.group_by,
    ...(fields.length > 0 ? { fields } : {}),
  };

  return { list, items };
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const user = await getUser(request);
  if (user?.routines?.blueprints !== true) {
    throw new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
    });
  }

  const slug = params.slug ?? "";
  if (!SLUG_RE.test(slug)) {
    throw new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
    });
  }

  const blueprint = await api<MiniappBlueprint>(request, `/blueprints/${encodeURIComponent(slug)}`).catch(() => null);
  if (!blueprint) {
    throw new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
    });
  }

  const origin = siteOrigin(request);
  const theme = getThemeView(blueprint.theme ?? formatInfo({ format: blueprint.format }).defaultTheme, blueprint.format);
  const preview = buildPreviewData(blueprint, origin);

  return data(
    { blueprint, theme, preview, origin },
    { headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" } },
  );
}

type ActionResult = { ok?: boolean; error?: string; intent?: string };

async function act({ request, params }: Route.ActionArgs) {
  assertSameOrigin(request);
  const user = await getUser(request);
  if (user?.routines?.blueprints !== true) {
    throw new Response("Not Found", {
      status: 404,
      headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
    });
  }
  const slug = params.slug ?? "";
  if (!SLUG_RE.test(slug)) return data({ error: "Invalid template" } satisfies ActionResult, 400);

  const form = await request.formData();
  const intent = String(form.get("intent") ?? "");

  if (intent === "update-template") {
    const name = String(form.get("name") ?? "").trim();
    const tagline = String(form.get("tagline") ?? "").trim();
    const visibility: ListVisibility = form.get("visibility") === "public" ? "public" : "private";
    if (!name) return data({ error: "Give the template a name", intent } satisfies ActionResult, 400);
    try {
      await api<MiniappBlueprint>(request, `/blueprints/${encodeURIComponent(slug)}`, {
        method: "PATCH",
        body: { name, tagline, visibility },
      });
      return { ok: true, intent } satisfies ActionResult;
    } catch (err) {
      return data({ ...formError(err), intent } satisfies ActionResult, 400);
    }
  }

  if (intent === "delete-template") {
    if (String(form.get("confirm") ?? "") !== "yes") {
      return data({ error: "Confirm to delete this template.", intent } satisfies ActionResult, 400);
    }
    try {
      await api(request, `/blueprints/${encodeURIComponent(slug)}`, { method: "DELETE" });
      return redirect("/templates");
    } catch (err) {
      return data({ ...formError(err), intent } satisfies ActionResult, 400);
    }
  }

  return data({ error: "Unknown action", intent } satisfies ActionResult, 400);
}

export async function action(args: Route.ActionArgs) {
  return afterChange(args.request, await act(args));
}

export default function TemplatePreview({ loaderData }: Route.ComponentProps) {
  const { blueprint, theme, preview, origin } = loaderData;
  const result = useActionData<typeof action>() as ActionResult | undefined;
  const fmtLabel = FORMATS[blueprint.format]?.label ?? blueprint.format;
  const shareUrl = `${origin}/templates/${encodeURIComponent(blueprint.slug)}`;
  const useHref = `/app/new?blueprint=${encodeURIComponent(blueprint.slug)}`;

  return (
    <div className="bg-sunk">
      <div className="mx-auto grid w-full max-w-[64rem] gap-6 px-4 pt-6 pb-16 sm:pt-8">
        <header className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link to="/templates" className="link tap-44 inline-flex items-center text-[0.9rem] text-ink-3">
              ← All templates
            </Link>
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-paper px-2.5 py-0.5 text-[0.78rem] font-medium text-ink-2 border border-line">
                {theme.name}
              </span>
              <span className="rounded-full bg-paper px-2.5 py-0.5 text-[0.78rem] font-medium text-ink-2 border border-line">
                {fmtLabel}
              </span>
              {blueprint.source === "custom" && (
                <span className="rounded-full bg-paper px-2.5 py-0.5 text-[0.78rem] font-medium text-ink-2 border border-line">
                  {blueprint.visibility === "public" ? "Public" : "Private"}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="grid gap-1.5">
              <StickerHeading sticker="templates" className="text-[1.85rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.2rem]">
                {blueprint.name}
              </StickerHeading>
              {blueprint.tagline && (
                <p className="max-w-2xl text-[0.98rem] text-ink-2">{blueprint.tagline}</p>
              )}
              {blueprint.source === "custom" && (
                <p className="text-[0.84rem] text-ink-3">
                  {blueprint.owner_handle ? `Saved by ${blueprint.owner_handle}` : "Custom template"}
                  {typeof blueprint.install_count === "number"
                    ? ` · ${blueprint.install_count} ${blueprint.install_count === 1 ? "install" : "installs"}`
                    : ""}
                </p>
              )}
            </div>
            <Link to={useHref} className="btn btn-want max-sm:w-full">
              Use this template
            </Link>
          </div>
        </header>

        <section aria-labelledby="live-preview-h" className="grid gap-2">
          <h2 id="live-preview-h" className="text-[0.95rem] font-semibold text-ink-2">
            Interactive preview
          </h2>
          <div className="overflow-hidden rounded-md border border-line bg-paper">
            <HeadingBase.Provider value={2}>
              <ListView
                list={preview.list}
                items={preview.items}
                suggestions={[]}
                comments={[]}
                commentsCursor={null}
                prices={{}}
                isWriter={false}
                role={null}
                origin={origin}
                theme={theme}
                preview
              />
            </HeadingBase.Provider>
          </div>
        </section>

        <section aria-labelledby="included-h" className="card grid gap-4 p-5 sm:p-6">
          <h2 id="included-h" className="text-[1.2rem] font-semibold">
            What's included
          </h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="grid gap-1">
              <dt className="text-[0.84rem] font-semibold text-ink-2">Layout</dt>
              <dd className="text-[0.92rem] text-ink">
                {theme.name}
                {blueprint.group_by ? ` (grouped by ${fieldName(blueprint.group_by)})` : ""}
              </dd>
            </div>

            {blueprint.reactions && blueprint.reactions.length > 0 && (
              <div className="grid gap-1">
                <dt className="text-[0.84rem] font-semibold text-ink-2">Reactions</dt>
                <dd className="text-[0.92rem] text-ink">{blueprint.reactions.join(" · ")}</dd>
              </div>
            )}

            <div className="grid gap-1.5 sm:col-span-2">
              <dt className="text-[0.84rem] font-semibold text-ink-2">
                Fields ({blueprint.fields.length})
              </dt>
              {blueprint.fields.length > 0 ? (
                <dd>
                  <ul className="grid gap-1.5 sm:grid-cols-2">
                    {blueprint.fields.map((f) => (
                      <li key={f.key} className="rounded-md bg-sunk px-3 py-2 text-[0.88rem]">
                        <span className="font-medium text-ink">{fieldName(f.key)}</span>
                        <span className="text-ink-3"> · {f.type}</span>
                        {f.options && f.options.length > 0 && (
                          <span className="block text-[0.8rem] text-ink-3">{f.options.join(", ")}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </dd>
              ) : (
                <dd className="text-[0.9rem] text-ink-3">No custom fields.</dd>
              )}
            </div>

            <div className="grid gap-1.5 sm:col-span-2">
              <dt className="text-[0.84rem] font-semibold text-ink-2">
                Routines ({blueprint.routines.length})
              </dt>
              {blueprint.routines.length > 0 ? (
                <dd>
                  <ul className="grid gap-2">
                    {blueprint.routines.map((r, idx) => {
                      const label = r.name || ROUTINE_KINDS[r.kind]?.name || r.kind;
                      return (
                        <li key={`${r.kind}-${idx}`} className="flex items-start gap-2.5 text-[0.9rem] text-ink">
                          <RoutineIcon kind={r.kind} size={22} className="mt-0.5 flex-none" />
                          <span className="min-w-0">
                            <span className="font-medium">{label}</span>
                            {r.default_paused && (
                              <span className="block text-[0.82rem] text-ink-3">Starts paused by default.</span>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </dd>
              ) : (
                <dd className="text-[0.9rem] text-ink-3">No routines included.</dd>
              )}
            </div>

            {blueprint.skill_starter && (
              <div className="grid gap-1 sm:col-span-2 border-t border-line pt-3">
                <dt className="text-[0.84rem] font-semibold text-ink-2">Starter preference</dt>
                <dd className="grid gap-0.5 text-[0.9rem]">
                  <span className="font-medium text-ink">{blueprint.skill_starter.title}</span>
                  <span className="text-ink-2">{blueprint.skill_starter.description}</span>
                </dd>
              </div>
            )}
          </dl>
        </section>

        {blueprint.mine === true && (
          <ManageCustomTemplate
            key={`${blueprint.slug}:${blueprint.name}:${blueprint.tagline}:${blueprint.visibility}`}
            blueprint={blueprint}
            shareUrl={shareUrl}
            result={result}
          />
        )}
      </div>
    </div>
  );
}

function ManageCustomTemplate({
  blueprint,
  shareUrl,
  result,
}: {
  blueprint: MiniappBlueprint;
  shareUrl: string;
  result?: ActionResult;
}) {
  const nav = useNavigation();
  const saving = nav.state === "submitting" && nav.formData?.get("intent") === "update-template";
  const deleting = nav.state === "submitting" && nav.formData?.get("intent") === "delete-template";
  const [name, setName] = useState(blueprint.name);
  const [tagline, setTagline] = useState(blueprint.tagline);
  const [visibility, setVisibility] = useState<ListVisibility>(blueprint.visibility ?? "private");

  return (
    <section aria-labelledby="manage-template-h" className="card grid gap-5 p-5 sm:p-6">
      <h2 id="manage-template-h" className="text-[1.2rem] font-semibold">
        Manage your template
      </h2>

      {blueprint.visibility === "public" && (
        <div className="grid gap-2 rounded-md bg-sunk p-4">
          <p className="text-[0.86rem] font-semibold text-ink">Shareable link</p>
          <div className="flex items-center gap-2">
            <code className="input flex min-w-0 flex-1 items-center py-2 font-mono text-[0.8rem]">
              <span className="truncate">{shareUrl}</span>
            </code>
            <CopyButton text={shareUrl} label="Copy link" className="btn flex-none" />
          </div>
        </div>
      )}

      <Form method="post" className="grid gap-4">
        <input type="hidden" name="intent" value="update-template" />
        <label className="field">
          <span className="label">Template name</span>
          <input
            name="name"
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="input"
          />
        </label>
        <label className="field">
          <span className="label">Tagline (optional)</span>
          <input
            name="tagline"
            maxLength={200}
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="Short description of when to use this template"
            className="input"
          />
        </label>
        <fieldset className="grid gap-1.5">
          <legend className="label mb-1">Visibility</legend>
          {(["private", "public"] as const).map((v) => (
            <label key={v} className="flex min-h-11 cursor-pointer items-center gap-3 text-[0.88rem]">
              <input
                type="radio"
                name="visibility"
                value={v}
                checked={visibility === v}
                onChange={() => setVisibility(v)}
                className="h-5 w-5 flex-none accent-[var(--ink)]"
              />
              <span>
                <span className="font-semibold">{v === "public" ? "Public" : "Private"}</span>
                <span className="text-ink-3">
                  {v === "public"
                    ? ": anyone with the link can preview and use it."
                    : ": only visible to you."}
                </span>
              </span>
            </label>
          ))}
        </fieldset>

        <div aria-live="polite">
          {result?.intent === "update-template" && result.error && (
            <p className="form-error" role="alert">
              {result.error}
            </p>
          )}
          {result?.intent === "update-template" && result.ok && (
            <p className="form-ok">Saved template changes.</p>
          )}
        </div>

        <button className="btn w-fit" disabled={saving}>
          {saving ? "Saving…" : "Save changes"}
        </button>
      </Form>

      <div className="grid gap-2 border-t border-line pt-4">
        <p className="label">Delete template</p>
        <p className="text-[0.88rem] text-ink-2">
          Deletes this template permanently. Lists already created from it won't be affected.
        </p>
        <details className="group">
          <summary className="textlink-btn inline-flex min-h-11 w-fit items-center text-[0.92rem] text-danger">
            Delete template…
          </summary>
          <Form method="post" className="mt-3 grid gap-2">
            <input type="hidden" name="intent" value="delete-template" />
            <input type="hidden" name="confirm" value="yes" />
            <p className="text-[0.9rem]">Delete “{blueprint.name}”?</p>
            <button className="btn btn-danger w-fit" disabled={deleting}>
              {deleting ? "Deleting…" : "Yes, delete template"}
            </button>
            {result?.intent === "delete-template" && result.error && (
              <p className="form-error" role="alert">
                {result.error}
              </p>
            )}
          </Form>
        </details>
      </div>
    </section>
  );
}
