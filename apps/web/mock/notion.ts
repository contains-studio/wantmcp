import type {
  ActorRef,
  FieldType,
  FieldValue,
  ItemStatus,
  ListFormat,
  ListSummary,
  ListVisibility,
  NotionColumnMapping,
  NotionConnection,
  NotionConnectionStatus,
  NotionExportResult,
  NotionImportResult,
  NotionSourcePreview,
  NotionSourceSummary,
  NotionSyncDirection,
  NotionTargetKind,
  Routine,
} from "../app/lib/types.ts";
import type { EntryRow, FieldDefRow, ItemRow, ListRow, Store } from "./store.ts";

interface MockNotionConn {
  user_id: string;
  auth_kind: "token" | "oauth";
  last4: string;
  workspace_id: string;
  workspace_name: string;
  workspace_icon: string;
  status: "ok" | "refused";
  status_at: string;
  created_at: string;
  updated_at: string;
}

interface MockSourceRow {
  row_id: string;
  text: string;
  details: string;
  status: ItemStatus;
  due_at: string | null;
  product_url: string | null;
  fields: Record<string, FieldValue>;
}

interface MockSourceSeed {
  summary: NotionSourceSummary;
  recommended_format: ListFormat;
  columns: NotionColumnMapping[];
  rows: MockSourceRow[];
}

const DEFAULT_SOURCES: MockSourceSeed[] = [
  {
    summary: {
      id: "ds_home_wishlist",
      kind: "data_source",
      title: "Home Setup Wishlist",
      icon: "🏡",
      url: "https://www.notion.so/home-setup-wishlist-ds",
      last_edited_time: "2026-12-08T10:15:00Z",
      database_id: "db_home_wishlist",
      property_count: 6,
    },
    recommended_format: "shopping",
    columns: [
      { notion_name: "Item", notion_type: "title", role: "title" },
      { notion_name: "Status", notion_type: "status", role: "status" },
      { notion_name: "Target Budget", notion_type: "number", role: "field", field_key: "budget", field_type: "number" },
      { notion_name: "Priority", notion_type: "select", role: "field", field_key: "priority", field_type: "choice" },
      { notion_name: "Product Link", notion_type: "url", role: "product_url" },
      { notion_name: "Notes", notion_type: "rich_text", role: "details" },
    ],
    rows: [
      {
        row_id: "nrow_chair",
        text: "Herman Miller Sayl Desk Chair",
        details: "Graphite frame with adjustable lumbar support",
        status: "open",
        due_at: null,
        product_url: "https://store.hermanmiller.com/sayl-chair",
        fields: { budget: 650, priority: "High" },
      },
      {
        row_id: "nrow_lamp",
        text: "BenQ ScreenBar Halo Monitor Light",
        details: "Wireless puck dimmer for late-night work",
        status: "in_progress",
        due_at: null,
        product_url: "https://www.benq.com/en-us/lighting/monitor-light/screenbar-halo.html",
        fields: { budget: 170, priority: "Medium" },
      },
      {
        row_id: "nrow_mat",
        text: "Grovemade Wool Felt Desk Pad (Large)",
        details: "Dark grey merino wool felt",
        status: "done",
        due_at: null,
        product_url: "https://grovemade.com/product/wool-felt-desk-pad/",
        fields: { budget: 80, priority: "Low" },
      },
    ],
  },
  {
    summary: {
      id: "ds_product_research",
      kind: "data_source",
      title: "Product Research",
      icon: "🔬",
      url: "https://www.notion.so/product-research-ds",
      last_edited_time: "2026-12-08T09:00:00Z",
      database_id: "db_product_research",
      property_count: 4,
    },
    recommended_format: "research",
    columns: [
      { notion_name: "Question", notion_type: "title", role: "title" },
      { notion_name: "Status", notion_type: "status", role: "status" },
      { notion_name: "Area", notion_type: "select", role: "field", field_key: "area", field_type: "choice" },
      { notion_name: "Context", notion_type: "rich_text", role: "details" },
    ],
    rows: [
      {
        row_id: "nrow_heatpump",
        text: "Which air-to-water heat pumps stay quiet below -10C?",
        details: "Compare COP ratings and dB levels at 1m",
        status: "open",
        due_at: null,
        product_url: null,
        fields: { area: "Heating" },
      },
      {
        row_id: "nrow_router",
        text: "Best Wi-Fi 7 mesh node with wired 10GbE backhaul",
        details: "Needs local admin UI without cloud subscription",
        status: "open",
        due_at: null,
        product_url: null,
        fields: { area: "Networking" },
      },
    ],
  },
  {
    summary: {
      id: "pg_projects_hub",
      kind: "page",
      title: "Projects Hub",
      icon: "📁",
      url: "https://www.notion.so/projects-hub-pg",
      last_edited_time: "2026-12-08T08:30:00Z",
    },
    recommended_format: "tasks",
    columns: [
      { notion_name: "Task", notion_type: "title", role: "title" },
      { notion_name: "Done", notion_type: "checkbox", role: "checkbox" },
    ],
    rows: [
      {
        row_id: "nrow_hub_1",
        text: "Set up Q1 vendor renewals sheet",
        details: "Review hosting and SaaS renewals before Jan 15",
        status: "open",
        due_at: null,
        product_url: null,
        fields: {},
      },
    ],
  },
  {
    summary: {
      id: "pg_weekend_checklist",
      kind: "page",
      title: "Weekend Launch Checklist",
      icon: "✅",
      url: "https://www.notion.so/weekend-launch-checklist-pg",
      last_edited_time: "2026-12-08T07:45:00Z",
    },
    recommended_format: "tasks",
    columns: [
      { notion_name: "Checklist item", notion_type: "title", role: "title" },
      { notion_name: "Done", notion_type: "checkbox", role: "checkbox" },
    ],
    rows: [
      {
        row_id: "nrow_wk_1",
        text: "Verify DNS TTL is lowered to 60s",
        details: "",
        status: "open",
        due_at: null,
        product_url: null,
        fields: {},
      },
      {
        row_id: "nrow_wk_2",
        text: "Confirm production backup snapshot finished",
        details: "",
        status: "done",
        due_at: null,
        product_url: null,
        fields: {},
      },
    ],
  },
];

let connections = new Map<string, MockNotionConn>();
let oauthStates = new Map<string, { user_id: string; expires_at: number }>();
let importedLinks = new Map<string, string>();
let extraSourcesByUser = new Map<string, MockSourceSeed[]>();

export function resetMockNotion() {
  connections = new Map();
  oauthStates = new Map();
  importedLinks = new Map();
  extraSourcesByUser = new Map();
}

export function notionConnectedForMock(userId: string): boolean {
  const conn = connections.get(userId);
  return !!conn && conn.status === "ok";
}

export function notionTargetSummary(
  targetKind: NotionTargetKind,
  targetId: string,
  userId?: string,
): { target_kind: NotionTargetKind; target_title: string | null; target_url: string | null } | null {
  const pool = [...DEFAULT_SOURCES, ...(userId ? (extraSourcesByUser.get(userId) ?? []) : [])];
  const hit = pool.find((s) => s.summary.kind === targetKind && s.summary.id === targetId);
  if (!hit) return null;
  return {
    target_kind: hit.summary.kind,
    target_title: hit.summary.title,
    target_url: hit.summary.url,
  };
}

export interface NotionMockCtx {
  store: () => Store;
  route: (method: string, path: string, handler: (a: { caller: any; params: string[]; body: any; url: URL }) => unknown) => void;
  helpers: {
    nowIso: () => string;
    newId: (prefix: string) => string;
    randomToken: (len?: number) => string;
    requireSession: (c: any) => { kind: "user"; user: any };
    canWrite: (c: any, listId: string) => boolean;
    getList: (id: string) => ListRow;
    actorRef: (c: any) => ActorRef;
    joinAllScopeAgents: (userId: string, listId: string) => void;
    listSummary: (l: ListRow, c: any) => ListSummary;
    createNotionSync: (c: any, listId: string, input: {
      target_kind: NotionTargetKind;
      target_id: string;
      direction: NotionSyncDirection;
      write_findings_to_body?: boolean;
      column_map?: NotionColumnMapping[];
    }) => Routine | null;
    notionSyncsFor: (userId: string) => Array<{ id: string; name: string; list: { id: string; title: string } }>;
    blockNotionForUser: (userId: string, reason: "notion_removed" | "notion_refused") => void;
    notFound: (what?: string) => Error;
    forbidden: (what?: string) => Error;
    invalid: (what: string) => Error;
    created: (v: unknown) => unknown;
  };
}

function normalizeDirection(raw: unknown): NotionSyncDirection {
  if (raw === "push" || raw === "pull" || raw === "two_way") return raw;
  return "push";
}

function toFieldType(raw: string | undefined): FieldType {
  if (raw === "number" || raw === "choice" || raw === "text" || raw === "date") return raw;
  return "text";
}

export function registerNotionRoutes({ store, route, helpers: h }: NotionMockCtx) {
  const connectionWire = (conn: MockNotionConn): NotionConnection => ({
    connected: true,
    auth_kind: conn.auth_kind,
    last4: conn.last4,
    workspace_id: conn.workspace_id,
    workspace_name: conn.workspace_name,
    workspace_icon: conn.workspace_icon,
    status: conn.status,
    status_at: conn.status_at,
    created_at: conn.created_at,
    updated_at: conn.updated_at,
    syncs: h.notionSyncsFor(conn.user_id),
  });

  const requireConnected = (userId: string): MockNotionConn => {
    const conn = connections.get(userId);
    if (!conn) throw h.invalid("Connect your Notion account first.");
    if (conn.status !== "ok") throw h.invalid("Notion stopped accepting your connection. Reconnect or update your token.");
    return conn;
  };

  const sourcesFor = (userId: string): MockSourceSeed[] => [
    ...DEFAULT_SOURCES,
    ...(extraSourcesByUser.get(userId) ?? []),
  ];

  route("GET", "/me/integrations/notion", ({ caller }) => {
    const s = h.requireSession(caller);
    const conn = connections.get(s.user.id);
    const res: NotionConnectionStatus = {
      oauth_available: true,
      connection: conn ? connectionWire(conn) : null,
    };
    return res;
  });

  route("PUT", "/me/integrations/notion/token", ({ caller, body }) => {
    const s = h.requireSession(caller);
    const token = typeof body.token === "string" ? body.token.trim() : "";
    if (!token || token.length < 8) {
      throw h.invalid("Paste your Notion internal integration token (starts with ntn_ or secret_).");
    }
    if (token === "bad_token" || token === "invalid") {
      throw h.invalid("Notion didn't accept that token. Check it in your Notion integration settings.");
    }
    const now = h.nowIso();
    const prev = connections.get(s.user.id);
    const conn: MockNotionConn = {
      user_id: s.user.id,
      auth_kind: "token",
      last4: token.slice(-4),
      workspace_id: "ws_mock_studio",
      workspace_name: "Personal Studio",
      workspace_icon: "🗂️",
      status: "ok",
      status_at: now,
      created_at: prev?.created_at ?? now,
      updated_at: now,
    };
    connections.set(s.user.id, conn);
    return connectionWire(conn);
  });

  route("POST", "/me/integrations/notion/check", ({ caller }) => {
    const s = h.requireSession(caller);
    const conn = connections.get(s.user.id);
    if (!conn) throw h.notFound("Notion isn't connected.");
    conn.status_at = h.nowIso();
    conn.updated_at = conn.status_at;
    return connectionWire(conn);
  });

  route("DELETE", "/me/integrations/notion", ({ caller }) => {
    const s = h.requireSession(caller);
    connections.delete(s.user.id);
    h.blockNotionForUser(s.user.id, "notion_removed");
    return { disconnected: true };
  });

  route("GET", "/me/integrations/notion/oauth/start", ({ caller }) => {
    const s = h.requireSession(caller);
    const state = h.randomToken(24);
    oauthStates.set(state, { user_id: s.user.id, expires_at: Date.now() + 10 * 60_000 });
    return {
      authorize_url: `/app/integrations/notion/callback?code=mock_notion_code&state=${encodeURIComponent(state)}`,
    };
  });

  route("POST", "/me/integrations/notion/oauth/exchange", ({ caller, body }) => {
    const s = h.requireSession(caller);
    const code = typeof body.code === "string" ? body.code.trim() : "";
    const state = typeof body.state === "string" ? body.state.trim() : "";
    const rec = state ? oauthStates.get(state) : undefined;
    if (!code || !rec || rec.user_id !== s.user.id || rec.expires_at < Date.now()) {
      throw h.invalid("This Notion authorization expired. Start again from Account.");
    }
    oauthStates.delete(state);
    const now = h.nowIso();
    const prev = connections.get(s.user.id);
    const conn: MockNotionConn = {
      user_id: s.user.id,
      auth_kind: "oauth",
      last4: "oaut",
      workspace_id: "ws_mock_oauth",
      workspace_name: "Personal Studio",
      workspace_icon: "🗂️",
      status: "ok",
      status_at: now,
      created_at: prev?.created_at ?? now,
      updated_at: now,
    };
    connections.set(s.user.id, conn);
    return connectionWire(conn);
  });

  route("GET", "/me/integrations/notion/sources", ({ caller, url }) => {
    const s = h.requireSession(caller);
    requireConnected(s.user.id);
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const kind = url.searchParams.get("kind");
    if (kind && kind !== "data_source" && kind !== "page") {
      throw h.invalid("kind must be data_source or page");
    }
    const items = sourcesFor(s.user.id)
      .map((x) => x.summary)
      .filter((src) => (!kind || src.kind === kind) && (!q || src.title.toLowerCase().includes(q)));
    return { data: items };
  });

  route("GET", "/me/integrations/notion/sources/{kind}/{id}/preview", ({ caller, params }) => {
    const s = h.requireSession(caller);
    requireConnected(s.user.id);
    const kind = params[0];
    const id = decodeURIComponent(params[1] ?? "");
    if (kind !== "data_source" && kind !== "page") throw h.invalid("kind must be data_source or page");
    const hit = sourcesFor(s.user.id).find((x) => x.summary.kind === kind && x.summary.id === id);
    if (!hit) throw h.notFound("Notion page or database not found.");
    const preview: NotionSourcePreview = {
      source: hit.summary,
      recommended_format: hit.recommended_format,
      columns: hit.columns.map((c) => ({ ...c })),
      sample_items: hit.rows.slice(0, 5).map((row) => ({
        text: row.text,
        details: row.details,
        status: row.status,
        due_at: row.due_at,
        product_url: row.product_url,
        fields: { ...row.fields },
      })),
      total_sampled: hit.rows.length,
      has_more: false,
    };
    return preview;
  });

  route("POST", "/integrations/notion/import", ({ caller, body }) => {
    const s = h.requireSession(caller);
    requireConnected(s.user.id);
    const sourceKind = body.source_kind;
    const sourceId = typeof body.source_id === "string" ? body.source_id.trim() : "";
    if ((sourceKind !== "data_source" && sourceKind !== "page") || !sourceId) {
      throw h.invalid("Choose a Notion database or page to import.");
    }
    const src = sourcesFor(s.user.id).find((x) => x.summary.kind === sourceKind && x.summary.id === sourceId);
    if (!src) throw h.notFound("Notion page or database not found.");

    const now = h.nowIso();
    const by = h.actorRef(s);
    let targetList: ListRow;
    if (typeof body.list_id === "string" && body.list_id.trim()) {
      targetList = h.getList(body.list_id.trim());
      if (!h.canWrite(s, targetList.id)) throw h.forbidden("You can't write to that list.");
    } else {
      const format: ListFormat =
        body.format === "shopping" || body.format === "tasks" || body.format === "research"
          ? body.format
          : src.recommended_format;
      const visibility: ListVisibility =
        body.visibility === "public" || body.visibility === "private"
          ? body.visibility
          : format === "shopping"
            ? "public"
            : "private";
      const title =
        typeof body.title === "string" && body.title.trim()
          ? body.title.trim().slice(0, 120)
          : src.summary.title;
      const description = typeof body.description === "string" ? body.description.trim().slice(0, 500) : "";
      targetList = {
        id: h.newId("lst"),
        title,
        description,
        owner_id: s.user.id,
        allow_outside_suggestions: visibility === "public",
        format,
        visibility,
        created_at: now,
        updated_at: now,
      };
      store().lists.push(targetList);
      store().members.push({
        id: h.newId("mem"),
        list_id: targetList.id,
        user_id: s.user.id,
        invited_email: null,
        role: "owner",
        status: "active",
        token: null,
        created_at: now,
      });
      h.joinAllScopeAgents(s.user.id, targetList.id);
    }

    const columns: NotionColumnMapping[] = Array.isArray(body.columns) ? body.columns : src.columns;
    const fieldsCreated: string[] = [];
    const liveFields = (targetList.fieldDefs ??= []);
    for (const col of columns) {
      if (col.role !== "field" || !col.field_key) continue;
      if (!liveFields.some((f) => f.key === col.field_key && !f.removed_at)) {
        const type = toFieldType(col.field_type);
        const options =
          type === "choice"
            ? [...new Set(src.rows.map((r) => String(r.fields[col.field_key!] ?? "")).filter(Boolean))]
            : [];
        const def: FieldDefRow = {
          id: h.newId("fld"),
          key: col.field_key,
          type,
          options,
          key_by: "person",
          created_by: by,
          created_at: now,
          removed_at: null,
        };
        liveFields.push(def);
        fieldsCreated.push(col.field_key);
      }
    }

    const maxItems =
      typeof body.max_items === "number" && body.max_items > 0 ? Math.min(200, Math.floor(body.max_items)) : 100;
    const rows = src.rows.slice(0, maxItems);
    let imported = 0;
    let updated = 0;

    for (const row of rows) {
      const linkKey = `${targetList.id}:${sourceKind}:${sourceId}:${row.row_id}`;
      const existingId = importedLinks.get(linkKey);
      const existing = existingId ? store().items.find((i) => i.id === existingId && i.list_id === targetList.id) : undefined;
      const fieldValues: Record<string, { v: number | string; b: "p" | "a" }> = {};
      for (const def of liveFields) {
        if (def.removed_at) continue;
        const val = row.fields[def.key];
        if (val !== undefined && val !== null && val !== "") fieldValues[def.id] = { v: val, b: "p" };
      }

      if (existing) {
        existing.text = row.text;
        existing.details = row.details || undefined;
        existing.status = row.status;
        if (Object.keys(fieldValues).length > 0) existing.fieldValues = fieldValues;
        updated += 1;
        continue;
      }

      const item: ItemRow = {
        id: h.newId("itm"),
        list_id: targetList.id,
        text: row.text,
        created_by: by,
        created_at: now,
        purchase: null,
        details: row.details || undefined,
        due_at: row.due_at,
        status: row.status,
        text_by: "person",
        ...(Object.keys(fieldValues).length > 0 ? { fieldValues } : {}),
      };
      store().items.push(item);
      importedLinks.set(linkKey, item.id);
      imported += 1;

      if (row.product_url) {
        const entry: EntryRow = {
          id: h.newId("ent"),
          item_id: item.id,
          list_id: targetList.id,
          status: "listed",
          author: by,
          title: row.text,
          description: row.details || "Imported from Notion",
          product_url: row.product_url,
          kind: "product",
          buy_url: row.product_url,
          image_url: null,
          retailer: (() => {
            try {
              return new URL(row.product_url).hostname.replace(/^www\./, "");
            } catch {
              return "Notion";
            }
          })(),
          coupon_code: null,
          deal_starts_at: null,
          deal_ends_at: null,
          created_at: now,
          updated_at: now,
          promoted_by: null,
          promoted_at: null,
        };
        store().entries.push(entry);
      }
    }

    targetList.updated_at = now;

    const routine = body.create_sync_routine
      ? h.createNotionSync(s, targetList.id, {
          target_kind: sourceKind,
          target_id: sourceId,
          direction: normalizeDirection(body.sync_direction),
          write_findings_to_body: body.write_findings_to_body ?? true,
          column_map: columns,
        })
      : null;

    const result: NotionImportResult = {
      list: h.listSummary(targetList, s),
      imported,
      updated,
      skipped: 0,
      remaining: Math.max(0, src.rows.length - rows.length),
      fields_created: fieldsCreated,
      ...(routine ? { routine } : {}),
    };
    return h.created(result);
  });

  route("POST", "/lists/{id}/notion/export", ({ caller, params, body }) => {
    const s = h.requireSession(caller);
    requireConnected(s.user.id);
    const l = h.getList(params[0]);
    if (!h.canWrite(s, l.id)) throw h.forbidden("You can't export a list you can't write to.");
    const parentPageId = typeof body.parent_page_id === "string" ? body.parent_page_id.trim() : "";
    if (!parentPageId) throw h.invalid("Choose a Notion parent page for the exported database.");
    const parentExists = sourcesFor(s.user.id).some((x) => x.summary.kind === "page" && x.summary.id === parentPageId);
    if (!parentExists) throw h.notFound("Notion parent page not found.");

    const title =
      typeof body.title === "string" && body.title.trim() ? body.title.trim().slice(0, 120) : l.title;
    const includeArchived = body.include_archived === true;
    const items = store().items.filter(
      (i) => i.list_id === l.id && !i.spam_at && !i.pending_review && (includeArchived || i.status !== "archived"),
    );
    const dbId = h.newId("ndb");
    const dsId = h.newId("nds");
    const url = `https://www.notion.so/${dsId}`;
    const now = h.nowIso();

    const listExtras = extraSourcesByUser.get(s.user.id) ?? [];
    listExtras.push({
      summary: {
        id: dsId,
        kind: "data_source",
        title,
        icon: "📋",
        url,
        last_edited_time: now,
        database_id: dbId,
        property_count: 4 + (l.fieldDefs?.filter((f) => !f.removed_at).length ?? 0),
      },
      recommended_format: l.format ?? "shopping",
      columns: [
        { notion_name: "Item", notion_type: "title", role: "title" },
        { notion_name: "Status", notion_type: "status", role: "status" },
      ],
      rows: items.map((i) => ({
        row_id: i.id,
        text: i.text,
        details: i.details ?? "",
        status: i.status ?? "open",
        due_at: i.due_at ?? null,
        product_url: null,
        fields: {},
      })),
    });
    extraSourcesByUser.set(s.user.id, listExtras);

    const routine = body.create_sync_routine
      ? h.createNotionSync(s, l.id, {
          target_kind: "data_source",
          target_id: dsId,
          direction: normalizeDirection(body.sync_direction),
          write_findings_to_body: body.write_findings_to_body ?? true,
        })
      : null;

    const res: NotionExportResult = {
      database_id: dbId,
      data_source_id: dsId,
      url,
      title,
      exported: items.length,
      remaining: 0,
      ...(routine ? { routine } : {}),
    };
    return h.created(res);
  });
}
