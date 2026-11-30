/**
 * Dark-gated Miniapp Blueprints gallery and focused install form for /app/new.
 * Rendered only when `user.routines?.blueprints === true`.
 */
import { useEffect, useState } from "react";
import { Form, Link, useNavigation } from "react-router";
import { FORMATS } from "~/lib/formats";
import { RefField } from "~/lib/ref";
import { RoutineIcon, ROUTINE_KINDS } from "~/lib/routine-icons";
import { AT_ONCE_KINDS } from "~/lib/routines";
import type { ListFormat, ListVisibility, MiniappBlueprint, MiniappBlueprintSummary } from "~/lib/types";

export interface BlueprintGalleryItem extends MiniappBlueprintSummary {
  layoutName: string;
}

export interface BlueprintInstallDetail extends MiniappBlueprint {
  layoutName: string;
}

const NOTICE_EXEMPT_KINDS = new Set(["exa_search", "restock", "list_changes"]);
const FORMAT_FILTERS: Array<{ value: ListFormat | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "shopping", label: "Shopping" },
  { value: "tasks", label: "Tasks" },
  { value: "research", label: "Research" },
];

export function blueprintRequiresFollow(bp: Pick<MiniappBlueprint, "routines">): boolean {
  return bp.routines.some((r) => !NOTICE_EXEMPT_KINDS.has(r.kind));
}

function BlueprintCard({ bp, custom = false }: { bp: BlueprintGalleryItem; custom?: boolean }) {
  const fmtLabel = FORMATS[bp.format]?.label ?? bp.format;
  return (
    <li className="card relative flex h-full flex-col justify-between gap-3 border border-transparent p-4 transition hover:border-line-strong sm:p-5">
      <div className="grid gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-[1.05rem] leading-snug font-semibold text-ink">
            <Link
              to={`/app/new?blueprint=${encodeURIComponent(bp.slug)}`}
              className="stretched-link"
            >
              {bp.name}
            </Link>
          </h3>
          <div className="flex flex-none items-center gap-1.5">
            {custom && (
              <span className="rounded-full border border-line bg-paper px-2 py-0.5 text-[0.74rem] font-medium text-ink-2">
                {bp.visibility === "public" ? "Public" : "Private"}
              </span>
            )}
            <span className="rounded-full bg-sunk px-2.5 py-0.5 text-[0.76rem] font-medium text-ink-2">
              {fmtLabel}
            </span>
          </div>
        </div>
        {bp.tagline && <p className="text-[0.88rem] leading-snug text-ink-2">{bp.tagline}</p>}
      </div>
      <div className="grid gap-1.5 border-t border-line pt-2.5 text-[0.8rem] text-ink-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p>
            {bp.layoutName} layout · {bp.field_count} {bp.field_count === 1 ? "field" : "fields"} · {bp.routine_count}{" "}
            {bp.routine_count === 1 ? "routine" : "routines"}
          </p>
          <Link
            to={`/templates/${encodeURIComponent(bp.slug)}`}
            className="link relative z-[2] inline-flex min-h-8 items-center text-[0.8rem] font-medium text-ink-2"
          >
            Preview<span className="sr-only"> {bp.name}</span>
          </Link>
        </div>
        {bp.reactions && bp.reactions.length > 0 && (
          <p className="truncate text-ink-3">Reactions: {bp.reactions.join(" · ")}</p>
        )}
      </div>
    </li>
  );
}

export function BlueprintGallery({ blueprints }: { blueprints: BlueprintGalleryItem[] }) {
  const [format, setFormat] = useState<ListFormat | "all">("all");
  if (blueprints.length === 0) return null;

  const filtered = format === "all" ? blueprints : blueprints.filter((bp) => bp.format === format);
  const mine = filtered.filter((bp) => bp.source === "custom" || bp.mine === true);
  const curated = filtered.filter((bp) => bp.source !== "custom" && bp.mine !== true);

  return (
    <section aria-labelledby="templates-h" className="grid gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="templates-h" className="text-[1.25rem] leading-snug font-semibold tracking-[-0.01em]">
          Start from a template
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <Link to="/templates" className="link inline-flex min-h-11 items-center text-[0.88rem] text-ink-2">
            Browse templates
          </Link>
          <a href="#new-h" className="link inline-flex min-h-11 items-center text-[0.88rem] text-ink-3">
            Or start blank ↓
          </a>
        </div>
      </div>

      <div role="group" aria-label="Filter templates by format" className="view-switch">
        {FORMAT_FILTERS.map((f) => {
          const active = format === f.value;
          return (
            <button
              key={f.value}
              type="button"
              aria-pressed={active}
              onClick={() => setFormat(f.value)}
              className={`view-tab ${active ? "is-on" : ""}`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {mine.length > 0 && (
        <div className="grid gap-2">
          <h3 className="text-[0.95rem] font-semibold text-ink-2">Your templates</h3>
          <ul className="grid gap-3 sm:grid-cols-2">
            {mine.map((bp) => (
              <BlueprintCard key={bp.slug} bp={bp} custom />
            ))}
          </ul>
        </div>
      )}

      {curated.length > 0 && (
        <div className="grid gap-2">
          {mine.length > 0 && <h3 className="text-[0.95rem] font-semibold text-ink-2">Curated templates</h3>}
          <ul className="grid gap-3 sm:grid-cols-2">
            {curated.map((bp) => (
              <BlueprintCard key={bp.slug} bp={bp} />
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export function BlueprintInstallForm({
  blueprint,
  hasExaKey,
  atOnceHintText,
  error,
}: {
  blueprint: BlueprintInstallDetail;
  hasExaKey: boolean;
  atOnceHintText: string;
  error?: string;
}) {
  const nav = useNavigation();
  const busy = nav.state === "submitting" && nav.formData?.get("intent") === "create-blueprint";
  const [title, setTitle] = useState(blueprint.name);
  const [vis, setVisibility] = useState<ListVisibility>("private");
  const [follow, setFollow] = useState<"" | "app" | "email">("");
  const [live, setLive] = useState(false);
  useEffect(() => setLive(true), []);

  const needsFollow = blueprintRequiresFollow(blueprint);
  const hasAtOnceRoutine = blueprint.routines.some((r) => AT_ONCE_KINDS.has(r.kind));
  const fmtLabel = FORMATS[blueprint.format]?.label ?? blueprint.format;

  return (
    <section aria-labelledby="bp-install-h" className="card grid gap-5 p-5 sm:p-7">
      <header className="grid gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link to="/app/new" className="link inline-flex min-h-11 w-fit items-center text-[0.88rem] text-ink-3">
            ← All templates
          </Link>
          <span className="rounded-full bg-sunk px-2.5 py-0.5 text-[0.78rem] font-medium text-ink-2">
            {fmtLabel} · {blueprint.layoutName} layout
          </span>
        </div>
        <h1 id="bp-install-h" className="text-[1.65rem] leading-tight font-semibold tracking-[-0.02em]">
          {blueprint.name}
        </h1>
        <p className="text-[0.95rem] text-ink-2">{blueprint.tagline}</p>
      </header>

      <div className="grid gap-2.5 rounded-md bg-sunk p-4 text-[0.88rem]">
        <p className="font-semibold text-ink">What gets created</p>
        <dl className="grid gap-2">
          <div className="flex flex-wrap gap-x-2">
            <dt className="font-medium text-ink-2">Layout:</dt>
            <dd className="text-ink">
              {blueprint.layoutName}
              {blueprint.group_by ? ` (grouped by ${blueprint.group_by})` : ""}
            </dd>
          </div>
          {blueprint.reactions && blueprint.reactions.length > 0 && (
            <div className="flex flex-wrap gap-x-2">
              <dt className="font-medium text-ink-2">Reactions:</dt>
              <dd className="text-ink">{blueprint.reactions.join(" · ")}</dd>
            </div>
          )}
          {blueprint.fields.length > 0 && (
            <div className="flex flex-wrap gap-x-2">
              <dt className="font-medium text-ink-2">Fields ({blueprint.fields.length}):</dt>
              <dd className="text-ink">{blueprint.fields.map((f) => f.key).join(", ")}</dd>
            </div>
          )}
          {blueprint.routines.length > 0 && (
            <div className="grid gap-1.5">
              <dt className="font-medium text-ink-2">Routines ({blueprint.routines.length}):</dt>
              <dd>
                <ul className="grid gap-1.5">
                  {blueprint.routines.map((r, idx) => {
                    const isExaPaused = r.kind === "exa_search" && !hasExaKey;
                    const label = r.name || ROUTINE_KINDS[r.kind]?.name || r.kind;
                    return (
                      <li key={`${r.kind}-${idx}`} className="flex items-start gap-2 text-ink">
                        <RoutineIcon kind={r.kind} size={22} className="mt-0.5 flex-none" />
                        <span className="min-w-0">
                          <span>{label}</span>
                          {isExaPaused && (
                            <span className="block text-[0.82rem] text-ink-3">
                              Starts paused until you save an Exa key in Account settings.
                            </span>
                          )}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </dd>
            </div>
          )}
        </dl>
      </div>

      <Form method="post" className="grid gap-4">
        <input type="hidden" name="intent" value="create-blueprint" />
        <input type="hidden" name="blueprint" value={blueprint.slug} />
        {needsFollow && <input type="hidden" name="needs_follow" value="1" />}
        <RefField />

        <label className="field">
          <span className="label">Title</span>
          <input
            name="title"
            required
            maxLength={140}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="input"
          />
        </label>

        <fieldset className="grid gap-1.5">
          <legend className="label mb-1">Who can see it?</legend>
          {(["private", "public"] as const).map((v) => (
            <label key={v} className="flex min-h-11 cursor-pointer items-center gap-3 text-[0.88rem]">
              <input
                type="radio"
                name="visibility"
                value={v}
                checked={vis === v}
                onChange={() => setVisibility(v)}
                className="h-5 w-5 flex-none accent-[var(--ink)]"
              />
              <span>
                <span className="font-semibold">{v === "public" ? "Public" : "Private"}</span>
                <span className="text-ink-3">
                  {v === "public" ? ": anyone with the link, and it can appear in search." : ": only you and people you invite."}
                </span>
              </span>
            </label>
          ))}
        </fieldset>

        {needsFollow && (
          <fieldset className="grid gap-1.5">
            <legend className="label mb-1">Where you'll see routine notices</legend>
            <label className="check">
              <input
                type="radio"
                name="follow"
                value="app"
                required
                checked={follow === "app"}
                onChange={() => setFollow("app")}
              />
              <span>In the app, under For you</span>
            </label>
            <label className="check rt-check">
              <input
                type="radio"
                name="follow"
                value="email"
                required
                checked={follow === "email"}
                onChange={() => setFollow("email")}
              />
              <span>
                <span className="block">In the app and by email</span>
                <span className="hint">One email a day with all your routines. You can change it in Notifications.</span>
              </span>
            </label>
            {hasAtOnceRoutine && (!live || follow === "email") && (
              <label className={`check rt-check ${live ? "pl-7" : "mt-1"}`}>
                <input type="checkbox" name="at_once" />
                <span>
                  <span className="block">Email me at once when a field matches</span>
                  <span className="hint">{atOnceHintText}</span>
                </span>
              </label>
            )}
          </fieldset>
        )}

        {(blueprint.skill_starter || (blueprint.seed_items && blueprint.seed_items.length > 0)) && (
          <fieldset className="grid gap-1.5">
            <legend className="label mb-1">Optional extras</legend>
            {blueprint.skill_starter && (
              <label className="check rt-check">
                <input type="checkbox" name="add_starter_skill" />
                <span>
                  <span className="block">Add starter preference</span>
                  <span className="hint">Creates “{blueprint.skill_starter.title}” so your agents know how to work on this list.</span>
                </span>
              </label>
            )}
            {blueprint.seed_items && blueprint.seed_items.length > 0 && (
              <label className="check rt-check">
                <input type="checkbox" name="include_seed_items" />
                <span>
                  <span className="block">Include example items</span>
                  <span className="hint">
                    Adds {blueprint.seed_items.length} example {blueprint.seed_items.length === 1 ? "item" : "items"} with filled-in fields.
                  </span>
                </span>
              </label>
            )}
          </fieldset>
        )}

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button className="btn btn-want w-full sm:w-fit" disabled={busy}>
            {busy ? "Creating…" : `Create ${blueprint.name} list`}
          </button>
          <Link to="/app/new" className="btn btn-ghost">
            Cancel
          </Link>
        </div>
      </Form>
    </section>
  );
}
