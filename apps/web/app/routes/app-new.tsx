import { Sticker, StickerHeading, formatSticker } from "~/components/Sticker";
/**
 * /app/new: make a list (format, title, who can see it). After it is made, the list opens with the
 * one next step: give it to your agent (?new=1 on the list page).
 */
import { preserveLookSlug, resolveLook } from "~/themes/catalogue.server";
import { cleanRef, RefField } from "~/lib/ref";
import { useState } from "react";
import { data, Form, Link, redirect, useActionData, useNavigation, useSearchParams } from "react-router";
import type { Route } from "./+types/app-new";
import { BlueprintGallery, BlueprintInstallForm, type BlueprintGalleryItem, type BlueprintInstallDetail } from "~/components/BlueprintGallery";
import { api, formError } from "~/lib/api.server";
import { requireUser } from "~/lib/auth.server";
import { FORMATS, type FormatInfo } from "~/lib/formats";
import { moneyPlaceholder, useCurrency } from "~/lib/hooks";
import { getNotionStatus } from "~/lib/notion.server";
import { atOnceHint } from "~/lib/routines";
import { assertSameOrigin } from "~/lib/session.server";
import type { BlueprintInstallOptions, ListFormat, ListSummary, ListVisibility, MiniappBlueprint, MiniappBlueprintSummary, ServiceKey } from "~/lib/types";

export function meta() {
  return [{ title: "New list · The Want MCP" }, { name: "robots", content: "noindex" }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const blueprintsEnabled = user.routines?.blueprints === true;
  if (!blueprintsEnabled) {
    const [lists, notionStatus] = await Promise.all([
      api<ListSummary[]>(request, "/me/lists").catch(() => [] as ListSummary[]),
      getNotionStatus(request),
    ]);
    return data(
      { first: lists.length === 0, blueprints: null as BlueprintGalleryItem[] | null, selectedBlueprint: null as BlueprintInstallDetail | null, hasExaKey: false, atOnceHintText: "", notionStatus },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const url = new URL(request.url);
  const rawSlug = url.searchParams.get("blueprint")?.trim() ?? "";
  const slug = /^[a-z0-9_-]{1,64}$/.test(rawSlug) ? rawSlug : null;

  const [lists, bpRes, selected, notionStatus] = await Promise.all([
    api<ListSummary[]>(request, "/me/lists").catch(() => [] as ListSummary[]),
    api<{ data: MiniappBlueprintSummary[] } | MiniappBlueprintSummary[]>(request, "/blueprints").catch(() => null),
    slug ? api<MiniappBlueprint>(request, `/blueprints/${encodeURIComponent(slug)}`).catch(() => null) : Promise.resolve(null),
    getNotionStatus(request),
  ]);

  const rawList = Array.isArray(bpRes) ? bpRes : (bpRes?.data ?? []);
  const blueprints: BlueprintGalleryItem[] = rawList.map((bp) => ({
    ...bp,
    layoutName: resolveLook(bp.theme, bp.format).template.name,
  }));

  let hasExaKey = false;
  if (selected?.routines.some((r) => r.kind === "exa_search")) {
    const keysRes = await api<{ data: ServiceKey[] } | ServiceKey[]>(request, "/me/service-keys").catch(() => null);
    const keys = Array.isArray(keysRes) ? keysRes : (keysRes?.data ?? []);
    hasExaKey = keys.some((k) => k.service === "exa" && k.status === "ok");
  }

  const selectedBlueprint: BlueprintInstallDetail | null = selected
    ? { ...selected, layoutName: resolveLook(selected.theme, selected.format).template.name }
    : null;

  return data(
    {
      first: lists.length === 0,
      blueprints,
      selectedBlueprint,
      hasExaKey,
      atOnceHintText: atOnceHint(user.routines),
      notionStatus,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function action({ request }: Route.ActionArgs) {
  assertSameOrigin(request);
  const form = await request.formData();
  const intent = String(form.get("intent") ?? "create-list");
  const title = String(form.get("title") ?? "").trim();
  if (!title) return data({ error: "Give the list a title", intent }, 400);

  if (intent === "create-blueprint") {
    const slug = String(form.get("blueprint") ?? "").trim();
    if (!/^[a-z0-9_-]{1,64}$/.test(slug)) return data({ error: "Choose a valid template", intent }, 400);
    const needsFollow = form.get("needs_follow") === "1";
    const followRaw = String(form.get("follow") ?? "");
    if (needsFollow && followRaw !== "app" && followRaw !== "email") {
      return data({ error: "Choose where you'll see routine notices", intent }, 400);
    }
    const blueprint_options: BlueprintInstallOptions = {
      add_starter_skill: form.get("add_starter_skill") === "on",
      include_seed_items: form.get("include_seed_items") === "on",
      ...(followRaw === "app"
        ? { follow: { email: false } }
        : followRaw === "email"
          ? { follow: { email: true, ...(form.get("at_once") === "on" ? { at_once: true } : {}) } }
          : {}),
    };
    try {
      const list = await api<ListSummary>(request, "/lists", {
        method: "POST",
        body: {
          title,
          visibility: form.get("visibility") === "public" ? "public" : "private",
          blueprint: slug,
          blueprint_options,
        },
        ref: cleanRef(form.get("ref")),
      });
      return redirect(`/l/${list.id}?new=1`);
    } catch (err) {
      return data({ ...formError(err), intent }, 400);
    }
  }

  try {
    const list = await api<ListSummary>(request, "/lists", {
      method: "POST",
      body: {
        title,
        description: String(form.get("description") ?? "").trim() || undefined,
        format: ["shopping", "tasks", "research"].includes(String(form.get("format"))) ? form.get("format") : "shopping",
        // Always explicit; anything but a deliberate "public" is private.
        visibility: form.get("visibility") === "public" ? "public" : "private",
        note: String(form.get("note") ?? "").trim() || undefined,
      },
      ref: cleanRef(form.get("ref")),
    });
    // Started from a look's preview (?look=): dress the new list in it.
    const look = String(form.get("look") ?? "");
    if (/^[a-z0-9-]{1,60}$/.test(look)) await api(request, `/lists/${list.id}`, { method: "PATCH", body: { theme: preserveLookSlug(look, list.format ?? "shopping") } }).catch(() => null);
    return redirect(`/l/${list.id}?new=1`);
  } catch (err) {
    return data({ ...formError(err), intent }, 400);
  }
}

export default function NewList({ loaderData }: Route.ComponentProps) {
  const result = useActionData<typeof action>() as { error?: string; intent?: string } | undefined;
  const showGallery = !loaderData.selectedBlueprint && loaderData.blueprints !== null && loaderData.blueprints.length > 0;
  return (
    <div className="bg-sunk">
      <div
        className={
          showGallery
            ? "mx-auto grid w-full max-w-[76rem] gap-5 px-4 pt-8 pb-16 sm:px-6 sm:pt-10"
            : "mx-auto grid w-full max-w-[47.5rem] gap-5 px-4 pt-8 pb-16 sm:pt-10"
        }
      >
        <Link to="/app" className="link tap-44 w-fit text-[0.9rem] text-ink-3">
          ← Your lists
        </Link>
        {loaderData.selectedBlueprint ? (
          <BlueprintInstallForm
            key={loaderData.selectedBlueprint.slug}
            blueprint={loaderData.selectedBlueprint}
            hasExaKey={loaderData.hasExaKey}
            atOnceHintText={loaderData.atOnceHintText}
            error={result?.intent === "create-blueprint" ? result.error : undefined}
          />
        ) : showGallery ? (
          <>
            <StickerHeading sticker="new-list" className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em]">New list</StickerHeading>
            <div className="grid items-start gap-6 md:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)] lg:gap-7 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] xl:gap-8">
              <CreateList first={loaderData.first} asSubheading error={result?.intent !== "create-blueprint" ? result?.error : undefined} />
              <BlueprintGallery blueprints={loaderData.blueprints!} />
            </div>
          </>
        ) : (
          <CreateList first={loaderData.first} error={result?.intent !== "create-blueprint" ? result?.error : undefined} />
        )}
        {!loaderData.selectedBlueprint && loaderData.notionStatus !== null && (
          <section aria-labelledby="notion-import-cta-h" className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <h2 id="notion-import-cta-h" className="text-[1rem] font-semibold text-ink">
                Or import from Notion
              </h2>
              <p className="mt-0.5 text-[0.88rem] text-ink-2">
                {loaderData.notionStatus.connection?.status === "ok"
                  ? `Pull a database or checklist from ${loaderData.notionStatus.connection.workspace_name || "your Notion workspace"}.`
                  : "Connect Notion to bring in an existing database or checklist."}
              </p>
            </div>
            <Link to="/app/import/notion" className="btn btn-ghost w-full sm:w-fit">
              {loaderData.notionStatus.connection?.status === "ok" ? "Import from Notion" : "Connect Notion"}
            </Link>
          </section>
        )}
      </div>
    </div>
  );
}

function CreateList({ first, asSubheading = false, error }: { first: boolean; asSubheading?: boolean; error?: string }) {
  const currency = useCurrency();
  const nav = useNavigation();
  const busy = nav.state === "submitting" && nav.formData?.get("intent") === "create-list";
  // ?format= from a "Start a … list" button picks the format; the person can still change it.
  const [params] = useSearchParams();
  const asked = params.get("format");
  const [format, setFormat] = useState<ListFormat>(asked === "tasks" || asked === "research" ? asked : "shopping");
  // An explicit choice, private until the person picks public.
  const [vis, setVisibility] = useState<ListVisibility>("private");
  const fi = FORMATS[format];
  return (
    <section aria-labelledby="new-h" className={asSubheading ? "card grid min-w-0 gap-4 p-5 lg:p-6" : "card grid gap-4 p-5 sm:p-7"}>
      {asSubheading ? (
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 id="new-h" className="text-[1.25rem] leading-tight font-semibold tracking-[-0.01em]">
            Start a blank list
          </h2>
          <a href="#templates-h" className="link inline-flex min-h-11 items-center text-[0.88rem] text-ink-3 md:hidden">
            Or choose a template ↓
          </a>
        </div>
      ) : (
        <StickerHeading sticker="new-list" id="new-h" className="text-[1.75rem] leading-tight font-semibold tracking-[-0.02em]">
          New list
        </StickerHeading>
      )}
      {/* Title first and focused; the rest fits on one phone screen with Create; extras one tap away. */}
      <Form method="post" className="grid gap-4">
        <input type="hidden" name="intent" value="create-list" />
        <RefField />
        {params.get("look") && <input type="hidden" name="look" value={params.get("look")!} />}
        <label className="field">
          <span className="label">Title</span>
          <input
            name="title"
            required
            autoFocus
            maxLength={140}
            placeholder={format === "shopping" ? "Christmas gifts" : format === "tasks" ? "Moving day" : "Heat pump questions"}
            className="input"
          />
        </label>
        <fieldset className="grid gap-1.5">
          <legend className="label mb-1">What is it for?</legend>
          {(Object.values(FORMATS) as FormatInfo[]).map((f) => (
            <label key={f.format} className={`flex min-h-11 cursor-pointer items-center gap-3 rounded-md border px-3 py-2.5 ${format === f.format ? "border-ink-3 bg-sunk" : "border-line"}`}>
              <input type="radio" name="format" value={f.format} checked={format === f.format} onChange={() => setFormat(f.format)} className="h-5 w-5 flex-none accent-[var(--ink)]" />
              <span className="min-w-0">
                <Sticker name={formatSticker[f.format]} size={26} className="format-choice-sticker" />
                <span className="font-semibold">{f.label}</span>
                <span className="text-[0.85rem] text-ink-3"> · {f.format === "shopping" ? "things to buy" : f.format === "tasks" ? "things to get done" : "questions to answer"}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <fieldset className="grid gap-1.5">
          <legend className="label mb-1">Who can see it?</legend>
          {(["private", "public"] as const).map((v) => (
            <label key={v} className="flex min-h-11 cursor-pointer items-center gap-3 text-[0.88rem]">
              {/* A fixed size that never shrinks: a long line beside it used to squeeze the radio. */}
              <input type="radio" name="visibility" value={v} checked={vis === v} onChange={() => setVisibility(v)} className="h-5 w-5 flex-none accent-[var(--ink)]" />
              <span>
                <Sticker name={v === "public" ? "public-list" : "private-list"} size={22} className="format-choice-sticker" />
                <span className="font-semibold">{v === "public" ? "Public" : "Private"}</span>
                <span className="text-ink-3">
                  {v === "public" ? ": anyone with the link, and it can appear in search." : ": only you and people you invite."}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-want w-full sm:w-fit" disabled={busy}>
          {busy ? "Creating…" : `Create ${fi.label.toLowerCase()} list`}
        </button>
        <details className="group">
          <summary className="textlink-btn inline-flex min-h-11 items-center gap-1.5 text-[0.9rem] no-underline">
            <span className="underline decoration-line-strong underline-offset-[3px]">Add a description or a note for agents</span>
            <span aria-hidden="true" className="inline-block w-[0.6em] text-center transition group-open:rotate-90">
              ›
            </span>
          </summary>
          <div className="mt-2 grid gap-4">
            <label className="field">
              <span className="label">Description (optional)</span>
              <textarea name="description" maxLength={500} className="textarea" placeholder={fi.detailsPlaceholder} />
            </label>
            <label className="field">
              <span className="label">Note for agents (optional)</span>
              <textarea name="note" maxLength={600} className="textarea min-h-16" placeholder={moneyPlaceholder("Gifts for Dad, about {50} each, ship to Denver", currency)} />
              <span className="hint">Everyone who can write this list, and their agents, can see it. Never public.</span>
            </label>
          </div>
        </details>
      </Form>
    </section>
  );
}
