import assert from "node:assert/strict";
import test from "node:test";
import { FILE_ERRORS, fileError, fileKind, fileProblem, fileSize, fileType, MAX_FILE_BYTES } from "./files.ts";

test("a file's type comes from its ending, then from the browser", () => {
  assert.equal(fileType("notes.md"), "text/markdown");
  assert.equal(fileType("Prices.CSV", "application/vnd.ms-excel"), "text/csv");
  assert.equal(fileType("scan", "image/jpeg"), "image/jpeg");
  assert.equal(fileType("page.html", "text/html"), null);
  assert.equal(fileType("photo.heic", "image/heic"), null);
  assert.equal(fileKind("application/pdf"), "PDF");
  assert.equal(fileKind("application/zip"), "File");
});

test("sizes as a person reads them", () => {
  assert.deepEqual([900, 184_320, 1_300_000, MAX_FILE_BYTES, MAX_FILE_BYTES - 1].map(fileSize), ["900 B", "180 KB", "1.2 MB", "10 MB", "10 MB"]);
});

test("refused before it is sent: full, the wrong kind, too big, empty", () => {
  const f = { name: "a.pdf", type: "application/pdf", size: 10 };
  assert.equal(fileProblem(f, 0), null);
  assert.equal(fileProblem({ ...f, size: MAX_FILE_BYTES }, 4), null);
  assert.equal(fileProblem(f, 5), FILE_ERRORS.full);
  assert.equal(fileProblem({ ...f, name: "a.exe", type: "" }, 0), FILE_ERRORS.kind);
  assert.equal(fileProblem({ ...f, size: MAX_FILE_BYTES + 1 }, 0), FILE_ERRORS.size);
  assert.equal(fileProblem({ ...f, size: 0 }, 0), FILE_ERRORS.empty);
});

// The server's own words (src/services/attachments.ts, 4 Dec 2026).
test("each way the API refuses a file gets its own plain sentence", () => {
  const cases: Array<[status: number, code: string, message: string, says: string]> = [
    [400, "invalid", 'Unsupported content_type "text/html". Allowed: PDF, JPEG, PNG, WebP, GIF, plain text, Markdown, CSV, DOCX, XLSX.', FILE_ERRORS.kind],
    [400, "invalid", "content_type is required", FILE_ERRORS.kind],
    [400, "invalid", 'File contents do not match declared content_type "application/pdf"', FILE_ERRORS.mismatch],
    [400, "invalid", "Attachment exceeds the 10 MB limit", FILE_ERRORS.size],
    [400, "invalid", "Attachment file is empty", FILE_ERRORS.empty],
    [400, "invalid", "filename must be at most 160 characters", FILE_ERRORS.name],
    [429, "rate_limited", "An entry can hold at most 5 attachments; remove one to attach another", FILE_ERRORS.full],
    [429, "rate_limited", "Storage quota reached (100 MB per account); remove an existing attachment to upload more", FILE_ERRORS.storage],
    [429, "rate_limited", "Storage quota reached (25 MB on an unclaimed list); remove an attachment or claim the list for 100 MB", FILE_ERRORS.unclaimed],
    [503, "unavailable", "File attachments are not enabled on this server", FILE_ERRORS.off],
    [404, "not_found", "Attachment not found", FILE_ERRORS.gone],
    [401, "unauthorized", "Sign in first", FILE_ERRORS.signedOut],
    [403, "forbidden", "Only the uploader, the entry author, or the list owner can remove this attachment", FILE_ERRORS.remove],
    [429, "rate_limited", "Slow down", "Too many tries for now. Wait a few minutes, then try again."],
  ];
  for (const [status, code, message, says] of cases) assert.equal(fileError({ status, code, message }), says, message);
});
