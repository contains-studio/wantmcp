/**
 * Files on an entry (SPEC 36): the limits, the words for a file's kind and size, and one plain sentence for each way the
 * API refuses one. Shared by the browser (which checks before it sends) and the server, and unit-tested.
 */
import { friendlyError } from "./errors.ts";

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_FILES = 5;

const WORD = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const EXCEL = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

/** What the API takes: its type, the word a person knows it by, and the endings it goes by. */
const KINDS: Array<[type: string, word: string, endings: string[]]> = [
  ["application/pdf", "PDF", ["pdf"]],
  ["image/jpeg", "JPEG", ["jpg", "jpeg"]],
  ["image/png", "PNG", ["png"]],
  ["image/webp", "WebP", ["webp"]],
  ["image/gif", "GIF", ["gif"]],
  ["text/plain", "Text", ["txt"]],
  ["text/markdown", "Markdown", ["md", "markdown"]],
  ["text/csv", "CSV", ["csv"]],
  [WORD, "Word", ["docx"]],
  [EXCEL, "Excel", ["xlsx"]],
];

/** For the file picker. Naming JPEG (and not HEIC) makes an iPhone hand over its photos as JPEG. */
export const FILE_ACCEPT = KINDS.flatMap(([type, , endings]) => [type, ...endings.map((e) => `.${e}`)]).join(",");

/** Shown in place of "Add a file" once an entry holds all it can, so the missing button has a reason. */
export const FILE_FULL_NOTE = `${MAX_FILES} files is the most that fit here. Remove one to add another.`;

export const FILE_ERRORS = {
  kind: "That kind of file can't be added. Use a PDF, picture, text, CSV, Word or Excel file.",
  mismatch: "That file can't be read: what's inside doesn't match its name.",
  size: "That file is too big. The limit is 10 MB.",
  empty: "That file is empty.",
  name: "That file's name is too long. Rename it and try again.",
  full: `There are already ${MAX_FILES} files here. Remove one to add another.`,
  storage: "Your 100 MB of file storage is full. Remove a file you don't need and try again.",
  unclaimed: "This list's 25 MB of file storage is full. Remove a file, or keep the list to get 100 MB.",
  off: "Files can't be added, opened or removed right now. Try again later.",
  gone: "This isn't on the list any more. Reload the page.",
  signedOut: "You're signed out. Sign in and try again.",
  remove: "Only the person who added this file, whoever posted what it's on, or the list owner can remove it.",
} as const;

/** The API's type for a file. Its ending first: browsers often don't know .md, and Windows calls a .csv an Excel file. */
export function fileType(name: string, given = ""): string | null {
  const ending = /\.([a-z0-9]+)$/i.exec(name)?.[1].toLowerCase();
  const type = given.split(";")[0].trim().toLowerCase();
  return (KINDS.find(([, , endings]) => ending && endings.includes(ending)) ?? KINDS.find(([t]) => t === type))?.[0] ?? null;
}

/** "PDF", "Word"…; a type added on the server later reads as "File". */
export const fileKind = (type: string): string => KINDS.find(([t]) => t === type)?.[1] ?? "File";

export function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = Math.round(bytes / 1024);
  if (kb < 1024) return `${kb} KB`;
  const mb = bytes / (1024 * 1024);
  return `${mb < 10 ? mb.toFixed(1).replace(/\.0$/, "") : Math.round(mb)} MB`;
}

/** Why this file can't be sent, before sending it; null when it can. The API checks again. */
export function fileProblem(file: { name: string; type: string; size: number }, already: number): string | null {
  if (already >= MAX_FILES) return FILE_ERRORS.full;
  if (!fileType(file.name, file.type)) return FILE_ERRORS.kind;
  if (file.size > MAX_FILE_BYTES) return FILE_ERRORS.size;
  if (file.size === 0) return FILE_ERRORS.empty;
  return null;
}

/** The API's refusal in plain words. Full and out of storage both come as `rate_limited`, so its message tells them apart. */
export function fileError(err: { status: number; code: string; message: string; details?: unknown }): string {
  const m = err.message;
  if (err.code === "unavailable") return FILE_ERRORS.off;
  if (err.status === 401) return FILE_ERRORS.signedOut;
  if (err.status === 404) return FILE_ERRORS.gone;
  if (err.code === "forbidden" && /uploader/i.test(m)) return FILE_ERRORS.remove;
  if (err.code === "rate_limited") {
    if (/at most \d+ attachments/i.test(m)) return FILE_ERRORS.full;
    if (/quota/i.test(m)) return /unclaimed/i.test(m) ? FILE_ERRORS.unclaimed : FILE_ERRORS.storage;
  }
  if (err.code === "invalid") {
    if (/unsupported content_type|content_type is required/i.test(m)) return FILE_ERRORS.kind;
    if (/do not match/i.test(m)) return FILE_ERRORS.mismatch;
    if (/10 MB/i.test(m)) return FILE_ERRORS.size;
    if (/is empty/i.test(m)) return FILE_ERRORS.empty;
    if (/filename/i.test(m)) return FILE_ERRORS.name;
  }
  return friendlyError(err);
}
