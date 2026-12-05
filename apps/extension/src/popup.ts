/**
 * The popup: sign in once, pick a list, check what was read from the page, add. Plain DOM, no framework; everything
 * it shows is the person's to change before it is sent.
 */
import { Api, ApiError, type Field, type Item, type ListFormat, type ListSummary } from "./lib/api.ts";
import { API_ORIGIN, AUTH_ORIGIN, CLIENT_ID, SCOPE } from "./lib/config.ts";
import { barePage, buildDraft, MAX_CHOSEN, pictures } from "./lib/draft.ts";
import { problem, save, sourceLine, type Draft } from "./lib/save.ts";
import { getSignIn, recentLists, setSignIn, takePending, tokenStore, useList, type Pending } from "./lib/store.ts";
import type { PageData } from "./reader/types.ts";

const KIND: Record<ListFormat, string> = { shopping: "To buy", tasks: "To get done", research: "To research" };
const WEB = "https://wantmcp.com";

const api = new Api(API_ORIGIN, { authOrigin: AUTH_ORIGIN, clientId: CLIENT_ID, scope: SCOPE, redirectUri: chrome.identity.getRedirectURL() }, tokenStore);
const app = document.getElementById("app")!;

type Child = Node | string | null | undefined | false;
function h<K extends keyof HTMLElementTagNameMap>(tag: K, attrs: Record<string, unknown> = {}, ...kids: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v as EventListener);
    else if (k === "class") el.className = String(v);
    else if (k === "value" && (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement)) el.value = String(v);
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of kids) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}

function mark(): HTMLElement {
  const span = h("span", { class: "mark", "aria-hidden": "true" });
  span.innerHTML =
    '<svg viewBox="0 0 32 32"><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h9.36a2.5 2.5 0 0 1 1.77.73l10.6 10.6a2.5 2.5 0 0 1 0 3.54l-9.36 9.36a2.5 2.5 0 0 1-3.54 0L4.73 17.63A2.5 2.5 0 0 1 4 15.86Z" fill="var(--want)"/><path d="M10.4 8.2c.9 0 1.6.6 1.9 1.3.3-.7 1-1.3 1.9-1.3 1.2 0 2 .9 2 2.1 0 1.9-2.4 3.3-3.9 4.4-1.5-1.1-3.9-2.5-3.9-4.4 0-1.2.8-2.1 2-2.1Z" fill="var(--want-ink)"/></svg>';
  return span;
}

const open = (url: string) => chrome.tabs.create({ url });

function money(amount: string, currency: string): string {
  try {
    return new Intl.NumberFormat(undefined, { style: "currency", currency: currency.toUpperCase() }).format(Number(amount.replace(/,/g, "")));
  } catch {
    return [currency.toUpperCase(), amount].filter(Boolean).join(" ");
  }
}
const shortUrl = (u: string) => u.replace(/^https:\/\//, "").replace(/\/$/, "");

// ---------- state ----------

let tabId: number | null = null;
let page: PageData = barePage("", "");
let pending: Pending | null = null;
let lists: ListSummary[] = [];
let recent: string[] = [];
let list: ListSummary | null = null;
let defs: Field[] = [];
let draft: Draft | null = null;
/** Fields the person changed; switching lists keeps them. */
const touched = new Set<keyof Draft>();
let notice: { kind: "err" | "info"; text: string; action?: { label: string; run: () => void } } | null = null;

// ---------- reading the page ----------

async function readPage(id: number): Promise<PageData> {
  const tab = await chrome.tabs.get(id).catch(() => null);
  const bare = barePage(tab?.url ?? "", tab?.title ?? "");
  try {
    await chrome.scripting.executeScript({ target: { tabId: id }, files: ["reader.js"] });
    const [res] = await chrome.scripting.executeScript({ target: { tabId: id }, func: () => (globalThis as { __wantmcpRead?: () => unknown }).__wantmcpRead?.() });
    const data = res?.result as PageData | undefined;
    return data && typeof data === "object" ? data : bare;
  } catch {
    // Pages an extension may not read (the browser's own, the Web Store): the address and title are enough to start.
    return bare;
  }
}

// ---------- screens ----------

let onSignInScreen = false;

async function beginSignIn() {
  renderSignIn({ busy: true });
  const r = (await chrome.runtime.sendMessage({ type: "sign-in" })) as { ok: boolean; error?: string };
  if (r?.ok) await start();
  else {
    await setSignIn(null);
    renderSignIn({ error: r?.error ?? "Sign-in didn't finish" });
  }
}

function renderSignIn(state: { busy?: boolean; error?: string } = {}) {
  onSignInScreen = true;
  app.replaceChildren(
    h(
      "section",
      { class: "signin" },
      mark(),
      h("h1", {}, state.busy ? "Finish signing in" : "Add to your lists"),
      h(
        "p",
        {},
        state.busy
          ? "Finish in the window that opened, then choose Allow. This carries on by itself."
          : "Save what you're looking at to The Want MCP. It reads a page only when you click it.",
      ),
      state.error ? h("div", { class: "notice err", role: "alert" }, state.error) : null,
      h("button", { class: "btn wide", type: "button", disabled: state.busy, onclick: beginSignIn }, state.busy ? "Waiting for the sign-in window" : "Sign in"),
      state.busy ? h("button", { class: "link-btn", type: "button", onclick: beginSignIn }, "Start again") : null,
      h("small", {}, "Nothing about your browsing is sent. ", h("a", { href: `${WEB}/privacy#chrome-extension`, target: "_blank", rel: "noopener" }, "Privacy")),
    ),
  );
}

// A sign-in finishing in its window (the service worker stores the tokens) moves this popup on, whatever it shows.
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.tokens?.newValue && onSignInScreen) start();
});

function renderMessage(title: string, body: string, action?: { label: string; run: () => void }) {
  app.replaceChildren(
    h("section", { class: "signin" }, mark(), h("h1", {}, title), h("p", {}, body), action ? h("button", { class: "btn wide", type: "button", onclick: action.run }, action.label) : null),
  );
}

async function chooseMoreLists() {
  const r = (await chrome.runtime.sendMessage({ type: "sign-in" })) as { ok: boolean; error?: string };
  if (r?.ok) await start();
  else {
    notice = { kind: "err", text: r?.error ?? "Sign-in didn't finish" };
    renderForm();
  }
}

/** Lists in the order the person last used them, then the rest as the server gave them. */
function ordered(filter = ""): ListSummary[] {
  const q = filter.trim().toLowerCase();
  const rank = (l: ListSummary) => {
    const i = recent.indexOf(l.id);
    return i === -1 ? 1e6 + lists.indexOf(l) : i;
  };
  return lists.filter((l) => !q || l.title.toLowerCase().includes(q)).sort((a, b) => rank(a) - rank(b));
}

function listPicker(onPick: (l: ListSummary) => void, opts: { current?: string | null } = {}): HTMLElement {
  const box = h("div", { class: "lists", role: "list" });
  const fill = (q: string) => {
    const shown = ordered(q);
    box.replaceChildren(
      ...(shown.length
        ? shown.map((l, i) =>
            h(
              "button",
              { type: "button", role: "listitem", "aria-current": l.id === opts.current ? "true" : undefined, onclick: () => onPick(l) },
              h("span", {}, l.title),
              h("small", {}, i === 0 && !q && recent[0] === l.id ? "last used" : KIND[l.format] ?? ""),
            ),
          )
        : [h("div", { class: "empty-lists" }, "No list by that name")]),
    );
  };
  fill("");
  const search = h("input", { class: "input", type: "search", placeholder: "Search your lists", "aria-label": "Search your lists", oninput: (e: Event) => fill((e.target as HTMLInputElement).value) });
  return h("div", { class: "picker-body" }, search, h("div", { style: "height:8px" }), box, h("button", { class: "link-btn", type: "button", onclick: chooseMoreLists }, "Choose more lists"));
}

async function switchTo(l: ListSummary) {
  list = l;
  notice = null;
  defs = await api.fields(l.id).catch(() => []);
  const fresh = buildDraft(l.format, page, pending);
  if (draft) {
    // What the person typed stays; the rest follows the new list's kind.
    for (const k of touched) if (k !== "format" && k !== "fields") (fresh as unknown as Record<string, unknown>)[k] = draft[k];
    for (const f of defs) if (draft.fields[f.key]) fresh.fields[f.key] = draft.fields[f.key];
  }
  draft = fresh;
  renderForm();
}

function input(key: keyof Draft, attrs: Record<string, unknown>): HTMLInputElement {
  return h("input", {
    class: "input",
    value: draft![key] as string,
    oninput: (e: Event) => {
      (draft as unknown as Record<string, unknown>)[key] = (e.target as HTMLInputElement).value;
      touched.add(key);
      if (notice?.kind === "err") {
        notice = null;
        document.querySelector(".notice.err")?.remove();
      }
    },
    ...attrs,
  });
}

function fieldInput(f: Field): HTMLElement {
  const id = `field-${f.key}`;
  const value = draft!.fields[f.key] ?? "";
  const set = (e: Event) => {
    draft!.fields[f.key] = (e.target as HTMLInputElement | HTMLSelectElement).value;
  };
  let el: HTMLElement;
  if (f.type === "choice") {
    el = h("select", { class: "input", id, onchange: set }, h("option", { value: "" }, "None"), ...f.options.map((o) => h("option", { value: o, selected: o === value }, o)));
  } else {
    const type = f.type === "date" ? "date" : f.type === "number" ? "text" : "url";
    el = h("input", { class: "input", id, type, value, inputmode: f.type === "number" ? "decimal" : undefined, placeholder: f.type === "link" ? "https://" : undefined, oninput: set });
  }
  return h("div", { class: f.type === "link" ? "wide" : undefined }, h("label", { class: "label", for: id }, f.key), el);
}

const SHOWN_PICTURES = 10;

function imagePicker(): HTMLElement {
  const pics = pictures(page, pending);
  const d = draft!;
  const hint = h("i", {});
  const clear = h("button", { class: "link-btn small", type: "button" }, "Clear");
  const grid = h("div", { class: "images", role: "group", "aria-label": "Pictures" });
  const more = pics.length > SHOWN_PICTURES ? h("button", { class: "link-btn small", type: "button" }, `Show ${pics.length - SHOWN_PICTURES} more`) : null;
  const sync = () => {
    for (const b of grid.querySelectorAll<HTMLButtonElement>("button.img")) {
      const n = d.images.indexOf(b.dataset.url!);
      b.setAttribute("aria-pressed", String(n >= 0));
      if (n >= 0) b.dataset.n = String(n + 1);
      else delete b.dataset.n;
      b.setAttribute("aria-label", `Picture ${b.dataset.i}${n === 0 ? ", the main one" : n > 0 ? `, ${n + 1} of ${d.images.length}` : ""}`);
    }
    hint.textContent = d.images.length ? `${d.images.length} chosen · 1 is the main one` : "Tap to choose any";
    clear.hidden = !d.images.length;
  };
  const toggle = (url: string) => {
    if (d.images.includes(url)) d.images = d.images.filter((u) => u !== url);
    else if (d.images.length >= MAX_CHOSEN) {
      hint.textContent = `Up to ${MAX_CHOSEN} pictures`;
      return;
    } else d.images = [...d.images, url];
    touched.add("images");
    sync();
  };
  for (const [i, url] of pics.entries()) {
    const btn = h("button", { class: "img", type: "button", "data-url": url, "data-i": String(i + 1), hidden: i >= SHOWN_PICTURES, onclick: () => toggle(url) });
    btn.append(
      h("img", {
        src: url,
        alt: "",
        referrerpolicy: "no-referrer",
        loading: "lazy",
        onerror: () => {
          btn.dataset.broken = "1";
          btn.hidden = true;
          if (d.images.includes(url)) {
            d.images = d.images.filter((u) => u !== url);
            sync();
          }
        },
      }),
    );
    grid.append(btn);
  }
  clear.addEventListener("click", () => {
    d.images = [];
    touched.add("images");
    sync();
  });
  more?.addEventListener("click", () => {
    for (const b of grid.querySelectorAll<HTMLButtonElement>("button.img")) {
      if (!b.dataset.broken) b.hidden = false;
    }
    more.remove();
  });
  sync();
  return h("div", {}, h("div", { class: "label" }, h("span", {}, "Pictures"), h("span", { class: "label-end" }, hint, clear)), grid, more);
}

function header(): HTMLElement {
  const listPanel = h("div", { class: "panel", hidden: true, id: "list-panel" });
  const menuPanel = h("div", { class: "panel", hidden: true, id: "menu-panel" });
  const toggle = (panel: HTMLElement, other: HTMLElement, btn: HTMLElement, fill: () => void) => {
    const show = panel.hidden;
    other.hidden = true;
    if (show) fill();
    panel.hidden = !show;
    btn.setAttribute("aria-expanded", String(show));
    if (show) panel.querySelector<HTMLElement>("input, button")?.focus();
  };
  const pickerBtn = h(
    "button",
    { class: "picker", type: "button", "aria-haspopup": "true", "aria-expanded": "false", "aria-controls": "list-panel", onclick: () => toggle(listPanel, menuPanel, pickerBtn, () => listPanel.replaceChildren(listPicker((l) => switchTo(l), { current: list?.id }))) },
    h("span", { class: "name" }, list?.title ?? "Choose a list"),
    h("span", { class: "kind" }, list ? KIND[list.format] : ""),
    h("span", { class: "chev", "aria-hidden": "true" }, "▾"),
  );
  const moreBtn = h(
    "button",
    {
      class: "more",
      type: "button",
      "aria-label": "Account",
      "aria-haspopup": "true",
      "aria-expanded": "false",
      "aria-controls": "menu-panel",
      onclick: () =>
        toggle(menuPanel, listPanel, moreBtn, () => {
          const who = h("div", { class: "who" }, "Signed in");
          api.whoami().then((w) => (who.textContent = w.actor.handle ? `Signed in as @${w.actor.handle}` : "Signed in"), () => undefined);
          menuPanel.replaceChildren(
            h(
              "div",
              { class: "menu" },
              who,
              h("button", { type: "button", onclick: () => open(`${WEB}/app`) }, "Open The Want MCP"),
              h("button", { type: "button", onclick: chooseMoreLists }, "Choose more lists"),
              h(
                "button",
                {
                  type: "button",
                  onclick: async () => {
                    await chrome.runtime.sendMessage({ type: "sign-out" });
                    renderSignIn();
                  },
                },
                "Sign out",
              ),
            ),
          );
        }),
    },
    "⋯",
  );
  return h("header", {}, mark(), pickerBtn, moreBtn, listPanel, menuPanel);
}

function noticeEl(): HTMLElement | null {
  if (!notice) return null;
  const n = notice;
  return h("div", { class: `notice ${n.kind}`, role: n.kind === "err" ? "alert" : "status" }, n.text, n.action ? " " : null, n.action ? h("button", { type: "button", class: "link-btn", onclick: n.action.run }, n.action.label) : null);
}

function renderForm() {
  if (!list || !draft) return;
  const d = draft;
  const fromPage = d.format === "shopping" && !touched.has("text") && !!page.product?.name && d.text === page.product.name;
  const mainLabel = d.format === "shopping" ? "What you want" : d.format === "tasks" ? "Task" : "Question";
  const body: Child[] = [];
  body.push(
    h(
      "div",
      {},
      h("label", { class: "label", for: "text" }, mainLabel, fromPage ? h("span", { class: "found" }, "From the page") : null),
      input("text", { id: "text", required: true, maxlength: 500, autocomplete: "off", placeholder: d.format === "research" ? page.title || "What do you want to find out?" : undefined }),
    ),
  );
  if (d.format === "shopping") {
    if (pictures(page, pending).length) body.push(imagePicker());
    body.push(
      h(
        "div",
        { class: "row" },
        h("div", {}, h("label", { class: "label", for: "price" }, "Price"), input("price", { id: "price", inputmode: "decimal", autocomplete: "off" })),
        h("div", {}, h("label", { class: "label", for: "currency" }, "Currency"), input("currency", { id: "currency", maxlength: 3, autocomplete: "off", style: "text-transform:uppercase", placeholder: "USD" })),
      ),
      h("div", {}, h("label", { class: "label", for: "retailer" }, "Shop"), input("retailer", { id: "retailer", maxlength: 80, autocomplete: "off" })),
    );
  }
  if (d.format === "tasks") body.push(h("div", {}, h("label", { class: "label", for: "due" }, "Due", h("i", {}, "Optional")), input("due", { id: "due", type: "date" })));
  if (d.format === "research" && d.selection) body.push(h("div", {}, h("div", { class: "label" }, "From this page", h("i", {}, "Your selection")), h("div", { class: "quote" }, `“${d.selection}”`)));
  if (defs.length) body.push(h("div", { class: "fields" }, ...defs.map(fieldInput)));
  body.push(
    h(
      "div",
      {},
      h("label", { class: "label", for: "notes" }, "Notes", h("i", {}, "Optional")),
      h("textarea", {
        class: "area",
        id: "notes",
        value: d.notes,
        placeholder: d.format === "research" ? "What you want to find out" : "Anything your agents should know",
        oninput: (e: Event) => {
          d.notes = (e.target as HTMLTextAreaElement).value;
          touched.add("notes");
        },
        onkeydown: (e: KeyboardEvent) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            form.requestSubmit();
          }
        },
      }),
    ),
  );
  const where = d.format === "shopping" ? d.productUrl : d.pageUrl;
  if (where) body.push(h("div", { class: "from" }, h("span", { class: "chip" }, d.format === "research" ? "Source" : d.format === "tasks" ? "Link" : page.site || "Page"), h("span", { class: "url", title: where }, shortUrl(where))));
  const n = noticeEl();
  if (n) body.push(n);

  const addBtn = h("button", { class: "btn", type: "submit" }, "Add to list");
  const form = h(
    "form",
    {
      novalidate: true,
      onsubmit: async (e: Event) => {
        e.preventDefault();
        await add(addBtn);
      },
    },
    h("main", {}, ...body),
    h(
      "footer",
      {},
      d.format === "research"
        ? h("span", { class: "quiet" }, d.selection ? "Saved with the question" : "")
        : h("span", { class: "quiet", "aria-hidden": "true" }, h("span", { class: "kbd" }, "Alt"), " ", h("span", { class: "kbd" }, "Shift"), " ", h("span", { class: "kbd" }, "S")),
      addBtn,
    ),
  );
  app.replaceChildren(header(), form);
  const text = form.querySelector<HTMLInputElement>("#text")!;
  text.focus();
  text.setSelectionRange(text.value.length, text.value.length);
}

async function add(btn: HTMLButtonElement) {
  if (!list || !draft) return;
  const l = list;
  const d = draft;
  const why = problem(d, defs);
  if (why) {
    notice = { kind: "err", text: why };
    renderForm();
    return;
  }
  btn.disabled = true;
  btn.textContent = "Adding…";
  try {
    const { item } = await save(api, l.id, d, defs);
    await useList(l.id);
    recent = await recentLists();
    notice = null;
    renderSaved(l, item, d);
  } catch (e) {
    if (e instanceof ApiError && e.code === "signed_out") return renderSignIn({ error: "Your sign-in ended. Sign in again" });
    const itemId = e instanceof ApiError && e.status === 409 ? (e.details?.item_id as string | undefined) : undefined;
    notice = itemId
      ? { kind: "err", text: `Already on ${l.title}`, action: { label: "View it", run: () => open(`${l.url}#${itemId}`) } }
      : { kind: "err", text: e instanceof Error ? e.message : "Something went wrong" };
    renderForm();
  }
}

function renderSaved(l: ListSummary, item: Item, d: Draft) {
  const price = d.format === "shopping" && d.price ? money(d.price, d.currency) : "";
  const sub = d.format === "shopping" ? [price, d.retailer].filter(Boolean).join(" · ") : d.format === "research" ? sourceLine({ pageUrl: d.pageUrl, selection: "" }) : d.due ? `Due ${d.due}` : "";
  app.replaceChildren(
    h(
      "section",
      { class: "done", role: "status" },
      h("div", { class: "tick", "aria-hidden": "true" }, "✓"),
      h("h1", {}, `Added to ${l.title}`),
      h(
        "div",
        { class: "saved-card" },
        d.images[0] ? h("img", { class: "thumb", src: d.images[0], alt: "", referrerpolicy: "no-referrer" }) : null,
        h("div", {}, h("b", {}, item.text), sub ? h("span", {}, sub) : null),
      ),
      h(
        "div",
        { class: "links" },
        h("button", { type: "button", onclick: () => open(item.url || l.url) }, "View list"),
        h(
          "button",
          {
            type: "button",
            onclick: async (e: Event) => {
              (e.target as HTMLButtonElement).disabled = true;
              try {
                await api.deleteItem(item.id);
                notice = { kind: "info", text: `Removed from ${l.title}` };
              } catch (err) {
                notice = { kind: "err", text: err instanceof Error ? err.message : "Couldn't undo it" };
              }
              renderForm();
            },
          },
          "Undo",
        ),
      ),
      h("p", {}, "Your agents see it next time they look."),
    ),
    h("div", { class: "again" }, h("div", { class: "label" }, "Add to another list"), listPicker((next) => switchTo(next), { current: l.id })),
  );
}

// ---------- start ----------

async function start() {
  onSignInScreen = false;
  app.replaceChildren(h("p", { class: "loading" }, "Reading this page"));
  if (!(await tokenStore.get())) {
    const s = await getSignIn();
    if (s?.state === "pending") return renderSignIn({ busy: true });
    if (s?.state === "failed") {
      await setSignIn(null);
      return renderSignIn({ error: s.error });
    }
    return renderSignIn();
  }
  const reading = tabId === null ? Promise.resolve(page) : readPage(tabId);
  let fetched: ListSummary[];
  try {
    [fetched, recent] = await Promise.all([api.lists(), recentLists()]);
  } catch (e) {
    if (e instanceof ApiError && e.code === "signed_out") return renderSignIn({ error: "Your sign-in ended. Sign in again" });
    return renderMessage("Can't reach The Want MCP", e instanceof Error ? e.message : "Try again in a moment", { label: "Try again", run: () => start() });
  }
  lists = fetched;
  page = await reading;
  if (!lists.length) {
    return renderMessage("No lists to add to", "Make a list on The Want MCP, or choose which of your lists this extension can add to.", { label: "Choose lists", run: chooseMoreLists });
  }
  await switchTo(ordered()[0]!);
}

document.addEventListener("keydown", (e) => {
  const openPanels = [...document.querySelectorAll<HTMLElement>(".panel:not([hidden])")];
  if (e.key !== "Escape" || !openPanels.length) return;
  for (const p of openPanels) p.hidden = true;
  for (const b of document.querySelectorAll("header [aria-expanded]")) b.setAttribute("aria-expanded", "false");
  e.preventDefault();
});

async function main() {
  const fromQuery = Number(new URLSearchParams(location.search).get("tab"));
  pending = await takePending();
  if (fromQuery) tabId = fromQuery;
  else tabId = (await chrome.tabs.query({ active: true, currentWindow: true }))[0]?.id ?? null;
  if (pending && tabId !== null && pending.tabId !== tabId) pending = null;
  await start();
}

main();
