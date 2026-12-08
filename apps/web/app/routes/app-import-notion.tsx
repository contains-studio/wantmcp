import { useState } from "react";
import { data, Form, Link, redirect, useActionData, useNavigation } from "react-router";
import type { Route } from "./+types/app-import-notion";
import { StickerHeading } from "~/components/Sticker";
import { api, formError } from "~/lib/api.server";
import { requireUser } from "~/lib/auth.server";
import { FORMATS } from "~/lib/formats";
import { getNotionStatus, importFromNotion, listNotionSourcesOptional, previewNotionSource } from "~/lib/notion.server";
import { kindFlag, routinesOn } from "~/lib/routines";
import { assertSameOrigin, flashCookie } from "~/lib/session.server";
import type {
  ListFormat,
  ListSummary,
  ListVisibility,
  NotionColumnMapping,
  NotionColumnRole,
  NotionImportInput,
  NotionSourcePreview,
  NotionSyncDirection,
  NotionTargetKind,
  Page,
} from "~/lib/types";

export function meta() {
  return [{ title: "Import from Notion · The Want MCP" }, { name: "robots", content: "noindex" }];
}

const COLUMN_ROLES: ReadonlyArray<readonly [NotionColumnRole, string]> = [
  ["title", "Item title"],
  ["status", "Status"],
  ["checkbox", "Done checkbox"],
  ["due_at", "Due date"],
  ["details", "Details"],
  ["product_url", "Product URL"],
  ["field", "Custom field"],
  ["best_price", "Best price (export)"],
  ["top_url", "Top URL (export)"],
  ["decision", "Decision (export)"],
  ["top_answer", "Top answer (export)"],
  ["want_link", "Want link"],
  ["ignore", "Ignore column"],
];

export async function loader({ request }: Route.LoaderArgs) {
  const user = await requireUser(request);
  const url = new URL(request.url);
  const q = url.searchParams.get("q")?.trim() ?? "";
  const selectedKindRaw = url.searchParams.get("kind");
  const selectedId = url.searchParams.get("source")?.trim() ?? "";
  const selectedKind: NotionTargetKind | null =
    selectedKindRaw === "data_source" || selectedKindRaw === "page" ? selectedKindRaw : null;

  const [notionStatus, listsRaw] = await Promise.all([
    getNotionStatus(request),
    api<ListSummary[] | Page<ListSummary>>(request, "/me/lists").catch(() => [] as ListSummary[]),
  ]);

  const lists = Array.isArray(listsRaw) ? listsRaw : (listsRaw?.data ?? []);
  const connected = notionStatus?.connection?.status === "ok";
  const sources = connected ? await listNotionSourcesOptional(request, { q: q || undefined }) : [];

  let preview: NotionSourcePreview | null = null;
  let previewError: string | null = null;
  if (connected && selectedKind && selectedId) {
    try {
      preview = await previewNotionSource(request, selectedKind, selectedId);
    } catch (err) {
      previewError = formError(err).error;
    }
  }

  const notionSyncVisible = kindFlag(routinesOn(user)?.kinds_visible, "notion_sync");

  return data(
    {
      user,
      notionStatus,
      lists,
      sources,
      q,
      selectedKind,
      selectedId,
      preview,
      previewError,
      notionSyncVisible,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function action({ request }: Route.ActionArgs) {
  await requireUser(request);
  assertSameOrigin(request);
  const form = await request.formData();
  if (String(form.get("intent") ?? "") !== "import-notion") {
    return data({ error: "Unknown action." }, 400);
  }

  const sourceKindRaw = String(form.get("source_kind") ?? "");
  const sourceKind: NotionTargetKind = sourceKindRaw === "page" ? "page" : "data_source";
  const sourceId = String(form.get("source_id") ?? "").trim();
  if (!sourceId) {
    return data({ error: "Choose a Notion database or page to import." }, 400);
  }

  const destination = String(form.get("destination") ?? "new");
  const listId = destination === "existing" ? String(form.get("list_id") ?? "").trim() : "";
  if (destination === "existing" && !listId) {
    return data({ error: "Choose an existing Want list to import into." }, 400);
  }

  const rawCols = String(form.get("columns_json") ?? "");
  let columns: NotionColumnMapping[] | undefined;
  if (rawCols) {
    try {
      const parsed = JSON.parse(rawCols) as NotionColumnMapping[];
      if (Array.isArray(parsed)) {
        columns = parsed.map((col, idx) => {
          const overrideRole = String(form.get(`col_role_${idx}`) ?? "");
          if (COLUMN_ROLES.some(([r]) => r === overrideRole)) {
            return { ...col, role: overrideRole as NotionColumnRole };
          }
          return col;
        });
      }
    } catch {
      // Ignore malformed column overrides and let the server use detected defaults.
    }
  }

  const formatRaw = String(form.get("format") ?? "");
  const format: ListFormat | undefined =
    formatRaw === "shopping" || formatRaw === "tasks" || formatRaw === "research" ? formatRaw : undefined;
  const visRaw = String(form.get("visibility") ?? "");
  const visibility: ListVisibility | undefined =
    visRaw === "public" || visRaw === "private" ? visRaw : undefined;
  const syncRaw = String(form.get("sync_direction") ?? "push");
  const syncDirection: NotionSyncDirection =
    syncRaw === "pull" || syncRaw === "two_way" ? syncRaw : "push";
  const createSync = form.get("create_sync_routine") === "on";

  const payload: NotionImportInput = {
    source_kind: sourceKind,
    source_id: sourceId,
    ...(destination === "existing"
      ? { list_id: listId }
      : {
          ...(String(form.get("title") ?? "").trim() ? { title: String(form.get("title")).trim() } : {}),
          ...(String(form.get("description") ?? "").trim() ? { description: String(form.get("description")).trim() } : {}),
          ...(format ? { format } : {}),
          ...(visibility ? { visibility } : {}),
        }),
    ...(columns ? { columns } : {}),
    ...(createSync
      ? {
          create_sync_routine: true,
          sync_direction: syncDirection,
          write_findings_to_body: form.get("write_findings_to_body") === "on",
        }
      : {}),
  };

  try {
    const res = await importFromNotion(request, payload);
    const parts: string[] = [];
    if (res.imported > 0) parts.push(`Imported ${res.imported} item${res.imported === 1 ? "" : "s"}`);
    if (res.updated > 0) parts.push(`updated ${res.updated}`);
    const summary = parts.length > 0 ? `${parts.join(", ")} from Notion.` : "Notion import finished.";
    return redirect(`/l/${res.list.id}`, {
      headers: { "Set-Cookie": flashCookie(request, summary) },
    });
  } catch (err) {
    return data({ error: formError(err).error }, 400);
  }
}

export default function ImportNotion({ loaderData }: Route.ComponentProps) {
  const actionData = useActionData<{ error?: string }>();
  const nav = useNavigation();
  const busy = nav.state === "submitting" && nav.formData?.get("intent") === "import-notion";
  const { notionStatus, lists, sources, q, selectedKind, selectedId, preview, previewError, notionSyncVisible } =
    loaderData;

  if (notionStatus === null) {
    return (
      <div className="wrap max-w-2xl py-8">
        <div className="card grid gap-3 p-6">
          <StickerHeading sticker="send-changes">Import from Notion</StickerHeading>
          <p className="text-ink-2">Notion integration isn't enabled on this server yet.</p>
          <Link to="/app/new" className="btn btn-ghost w-fit">
            Back to New list
          </Link>
        </div>
      </div>
    );
  }

  const conn = notionStatus.connection;

  return (
    <div className="wrap grid max-w-3xl gap-6 py-8">
      <div className="grid gap-2">
        <Link to="/app/new" className="link tap-44 inline-block w-fit text-[0.88rem] text-ink-3">
          &larr; New list
        </Link>
        <StickerHeading sticker="send-changes">Import from Notion</StickerHeading>
        <p className="text-ink-2">
          Turn a Notion database or checklist into a Want list that you and your agents can work on, with optional live sync.
        </p>
      </div>

      {!conn || conn.status !== "ok" ? (
        <section className="card grid gap-3 p-6">
          <h2 className="text-[1.08rem] font-semibold">
            {conn?.status === "refused" ? "Notion needs a fresh connection" : "Connect Notion first"}
          </h2>
          <p className="text-[0.92rem] text-ink-2">
            {conn?.status === "refused"
              ? "Notion stopped accepting your previous token. Update it on your Account page before browsing sources."
              : "Connect your Notion workspace with Notion sign-in or an internal integration token on your Account page."}
          </p>
          <Link to="/app/account#notion" className="btn btn-want w-full sm:w-fit">
            Go to Account Notion settings
          </Link>
        </section>
      ) : (
        <div className="grid gap-6">
          <section aria-labelledby="sources-h" className="card grid gap-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="sources-h" className="text-[1.05rem] font-semibold">
                1. Choose a Notion database or page
              </h2>
              <span className="text-[0.85rem] text-ink-3">
                {conn.workspace_icon ? `${conn.workspace_icon} ` : ""}
                {conn.workspace_name || "Connected workspace"}
              </span>
            </div>

            <Form method="get" className="flex flex-wrap gap-2">
              <label className="sr-only" htmlFor="notion-search">
                Filter Notion databases and pages
              </label>
              <input
                id="notion-search"
                type="search"
                name="q"
                defaultValue={q}
                className="input min-w-0 flex-1"
                placeholder="Search databases or pages…"
              />
              {selectedKind && selectedId && (
                <>
                  <input type="hidden" name="kind" value={selectedKind} />
                  <input type="hidden" name="source" value={selectedId} />
                </>
              )}
              <button className="btn btn-ghost">Search</button>
            </Form>

            {sources.length === 0 ? (
              <p className="text-[0.9rem] text-ink-2">
                {q
                  ? `No Notion pages or databases matched "${q}".`
                  : "No shared Notion databases or pages found. Share a database or page with your integration in Notion first."}
              </p>
            ) : (
              <ul className="grid gap-2 sm:grid-cols-2">
                {sources.map((src) => {
                  const active = selectedKind === src.kind && selectedId === src.id;
                  const params = new URLSearchParams();
                  if (q) params.set("q", q);
                  params.set("kind", src.kind);
                  params.set("source", src.id);
                  return (
                    <li key={`${src.kind}:${src.id}`}>
                      <Link
                        to={`/app/import/notion?${params.toString()}`}
                        className={`card flex h-full items-start justify-between gap-3 border p-3.5 transition ${
                          active ? "border-accent bg-sunk" : "border-line hover:border-line-strong"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="break-words font-medium text-ink">
                            {src.icon ? `${src.icon} ` : ""}
                            {src.title}
                          </p>
                          <p className="mt-0.5 text-[0.82rem] text-ink-3">
                            {src.kind === "page" ? "Page checklist" : "Database"}
                            {typeof src.property_count === "number" ? ` · ${src.property_count} columns` : ""}
                          </p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center rounded-full border bg-sunk px-2.5 py-0.5 text-[0.78rem] font-medium ${
                            active ? "border-accent text-accent" : "border-line text-ink-2"
                          }`}
                        >
                          {active ? "Selected" : "Preview"}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {previewError && (
            <p className="form-error" role="alert">
              {previewError}
            </p>
          )}

          {preview && (
            <ImportPreviewForm
              key={`${preview.source.kind}:${preview.source.id}`}
              preview={preview}
              lists={lists}
              notionSyncVisible={notionSyncVisible}
              actionError={actionData?.error}
              busy={busy}
            />
          )}
        </div>
      )}
    </div>
  );
}

function ImportPreviewForm({
  preview,
  lists,
  notionSyncVisible,
  actionError,
  busy,
}: {
  preview: NotionSourcePreview;
  lists: ListSummary[];
  notionSyncVisible: boolean;
  actionError?: string;
  busy: boolean;
}) {
  const [destination, setDestination] = useState<"new" | "existing">("new");
  const [format, setFormat] = useState<ListFormat>(preview.recommended_format);
  const [enableSync, setEnableSync] = useState(false);

  return (
    <section aria-labelledby="preview-h" className="card grid gap-5 p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 id="preview-h" className="text-[1.08rem] font-semibold">
            2. Review &amp; import “{preview.source.title}”
          </h2>
          <p className="mt-0.5 text-[0.85rem] text-ink-2">
            Found {preview.total_sampled} item{preview.total_sampled === 1 ? "" : "s"}
            {preview.has_more ? " (more available on import)" : ""} · Suggested format:{" "}
            <strong>{FORMATS[preview.recommended_format]?.label ?? preview.recommended_format}</strong>
          </p>
        </div>
        <a
          href={preview.source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="link text-[0.85rem]"
        >
          Open in Notion<span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>

      <Form method="post" className="grid gap-5">
        <input type="hidden" name="intent" value="import-notion" />
        <input type="hidden" name="source_kind" value={preview.source.kind} />
        <input type="hidden" name="source_id" value={preview.source.id} />
        <input type="hidden" name="columns_json" value={JSON.stringify(preview.columns)} />

        <fieldset className="grid gap-2">
          <legend className="label mb-1">Destination</legend>
          <label className="check">
            <input
              type="radio"
              name="destination"
              value="new"
              checked={destination === "new"}
              onChange={() => setDestination("new")}
            />
            <span>Create a new Want list</span>
          </label>
          {lists.length > 0 && (
            <label className="check">
              <input
                type="radio"
                name="destination"
                value="existing"
                checked={destination === "existing"}
                onChange={() => setDestination("existing")}
              />
              <span>Import into an existing Want list (updates previously imported items)</span>
            </label>
          )}
        </fieldset>

        {destination === "new" ? (
          <div className="grid gap-3 rounded-[10px] border border-line bg-sunk p-4">
            <label className="field">
              <span className="label">List title</span>
              <input
                name="title"
                type="text"
                className="input"
                defaultValue={preview.source.title}
                maxLength={120}
                required
              />
            </label>
            <label className="field">
              <span className="label">Description (optional)</span>
              <input name="description" type="text" className="input" maxLength={500} placeholder="Notes about this list" />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="field">
                <span className="label">List format</span>
                <select
                  name="format"
                  className="input"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as ListFormat)}
                >
                  <option value="shopping">Shopping</option>
                  <option value="tasks">Tasks</option>
                  <option value="research">Research</option>
                </select>
              </label>
              <label className="field">
                <span className="label">Visibility</span>
                <select
                  name="visibility"
                  className="input"
                  defaultValue={preview.recommended_format === "shopping" ? "public" : "private"}
                >
                  <option value="private">Private (invited writers only)</option>
                  <option value="public">Public link</option>
                </select>
              </label>
            </div>
          </div>
        ) : (
          <label className="field">
            <span className="label">Target Want list</span>
            <select name="list_id" className="input" required>
              <option value="">Choose a list…</option>
              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.title} ({FORMATS[l.format ?? "shopping"]?.label ?? l.format})
                </option>
              ))}
            </select>
          </label>
        )}

        {preview.columns.length > 0 && (
          <div className="grid gap-2">
            <p className="label">Detected columns</p>
            <div className="overflow-x-auto rounded-[10px] border border-line">
              <table className="w-full border-collapse text-left text-[0.88rem]">
                <thead>
                  <tr className="border-b border-line bg-sunk text-ink-2">
                    <th className="px-3 py-2 font-medium">Notion property</th>
                    <th className="hidden px-3 py-2 font-medium sm:table-cell">Type</th>
                    <th className="px-3 py-2 font-medium">Maps to</th>
                  </tr>
                </thead>
                <tbody>
                  {preview.columns.map((col, idx) => (
                    <tr key={`${col.notion_name}-${idx}`} className="border-b border-line last:border-b-0">
                      <td className="px-3 py-2 font-medium text-ink">
                        {col.notion_name}
                        {col.field_key ? (
                          <span className="ml-1.5 text-[0.78rem] text-ink-3">({col.field_key})</span>
                        ) : null}
                        <span className="block text-[0.78rem] font-normal text-ink-3 sm:hidden">{col.notion_type}</span>
                      </td>
                      <td className="hidden px-3 py-2 text-ink-3 sm:table-cell">{col.notion_type}</td>
                      <td className="px-3 py-2">
                        <label className="sr-only" htmlFor={`col-role-${idx}`}>
                          Mapping for {col.notion_name}
                        </label>
                        <select
                          id={`col-role-${idx}`}
                          name={`col_role_${idx}`}
                          className="input min-w-[8.5rem] py-1 text-[0.85rem]"
                          defaultValue={col.role}
                        >
                          {COLUMN_ROLES.map(([r, label]) => (
                            <option key={r} value={r}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {preview.sample_items.length > 0 && (
          <div className="grid gap-2">
            <p className="label">Sample items ({preview.sample_items.length})</p>
            <ul className="grid gap-2">
              {preview.sample_items.map((item, i) => (
                <li key={i} className="rounded-[10px] border border-line bg-sunk px-3.5 py-2.5 text-[0.9rem]">
                  <p className="font-medium text-ink">{item.text}</p>
                  {(item.details || item.product_url) && (
                    <p className="mt-0.5 break-words text-[0.82rem] text-ink-2">
                      {item.details}
                      {item.details && item.product_url ? " · " : ""}
                      {item.product_url ? item.product_url : ""}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}

        {notionSyncVisible && (
          <div className="grid gap-3 rounded-[10px] border border-line bg-sunk p-4">
            <label className="check">
              <input
                type="checkbox"
                name="create_sync_routine"
                checked={enableSync}
                onChange={(e) => setEnableSync(e.target.checked)}
              />
              <span>Keep synced with Notion after importing</span>
            </label>
            {enableSync && (
              <div className="grid gap-3 pl-7">
                <label className="field">
                  <span className="label">Sync direction</span>
                  <select name="sync_direction" className="input" defaultValue="two_way">
                    <option value="push">Push list changes to Notion</option>
                    <option value="two_way">Two-way sync (push changes + periodic Notion pull)</option>
                    <option value="pull">Pull new Notion rows periodically</option>
                  </select>
                </label>
                <label className="check">
                  <input type="checkbox" name="write_findings_to_body" defaultChecked />
                  <span>Write prices, products &amp; answers into the Notion page body</span>
                </label>
              </div>
            )}
          </div>
        )}

        {actionError && (
          <p className="form-error" role="alert">
            {actionError}
          </p>
        )}

        <button className="btn btn-want w-full sm:w-fit" disabled={busy}>
          {busy ? "Importing…" : "Import into Want list"}
        </button>
      </Form>
    </section>
  );
}
