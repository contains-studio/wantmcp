/**
 * Files on an entry (SPEC 36): a receipt, a quote, a spec. Everyone who can see the list can open them; people who can
 * write it add (pick, or drop on the entry) and remove. They are files, not the product's pictures: a row each, no
 * preview, and a name someone else wrote is only ever text.
 */
import { useContext, useRef, useState, type DragEvent, type ReactNode } from "react";
import { useFetcher, useRevalidator } from "react-router";
import { FILE_ACCEPT, FILE_ERRORS, FILE_FULL_NOTE, fileKind, fileProblem, fileSize, fileType, MAX_FILES } from "~/lib/files";
import { NETWORK_MESSAGE } from "~/lib/errors";
import { useHydrated } from "~/lib/hooks";
import type { Attachment, Entry } from "~/lib/types";
import { closeMenuOf, Icon, Menu, MenuSub, useCloseOnDone } from "./Actions";
import { PreviewContext } from "./preview";
import type { IntentResult } from "./WriteTools";

type Sending = { key: number; name: string; percent: number; error?: string; cancel?: () => void };
type Target = Pick<Entry, "id" | "list_id" | "title" | "attachments">;

const uploadPath = (e: Target) => `/l/${encodeURIComponent(e.list_id)}/entries/${encodeURIComponent(e.id)}/files`;

/** Send one file. An XMLHttpRequest, because fetch can't say how far an upload has got. */
function send(path: string, file: File, onPercent: (n: number) => void) {
  const xhr = new XMLHttpRequest();
  const done = new Promise<string | null>((resolve) => {
    xhr.upload.onprogress = (e) => e.lengthComputable && onPercent(Math.round((e.loaded / e.total) * 100));
    xhr.onerror = () => resolve(NETWORK_MESSAGE);
    xhr.onabort = () => resolve(null);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) return resolve(null);
      let error: unknown;
      try {
        error = JSON.parse(xhr.responseText).error;
      } catch {
        // not our answer: something in between refused it
      }
      resolve(typeof error === "string" ? error : xhr.status === 413 ? FILE_ERRORS.size : "That file couldn't be added. Try again.");
    };
  });
  const form = new FormData();
  form.set("filename", file.name);
  form.set("content_type", fileType(file.name, file.type) ?? file.type);
  form.set("file", file);
  xhr.open("POST", path);
  xhr.send(form);
  return { done, cancel: () => xhr.abort() };
}

/** One entry's files: what its card, its ⋯ menu and its drop area share. */
export function useEntryFiles(entry: Target, canWrite: boolean) {
  const preview = useContext(PreviewContext);
  const writer = canWrite && !preview;
  const input = useRef<HTMLInputElement>(null);
  const next = useRef(0);
  const refreshed = useRef(Promise.resolve());
  const [rows, setSending] = useState<Sending[]>([]);
  const [over, setOver] = useState(false);
  const revalidator = useRevalidator();
  const files = entry.attachments ?? [];
  const full = files.length >= MAX_FILES;
  // "Already 5 files" is only said while it's true.
  const sending = rows.filter((s) => full || s.error !== FILE_ERRORS.full);

  const patch = (key: number, change: Partial<Sending>) => setSending((all) => all.map((s) => (s.key === key ? { ...s, ...change } : s)));
  const drop = (key: number) => setSending((all) => all.filter((s) => s.key !== key));

  async function add(picked: File[]) {
    let count = files.length + sending.filter((s) => !s.error).length;
    const queue = picked.map((file) => {
      const error = fileProblem(file, count) ?? undefined;
      if (!error) count++;
      return { file, row: { key: next.current++, name: file.name, percent: 0, error } as Sending };
    });
    // A refusal is read and done with: the next try clears it.
    setSending((all) => [...all.filter((s) => !s.error), ...queue.map((q) => q.row)]);
    await Promise.all(
      queue
        .filter((q) => !q.row.error)
        .map(async ({ file, row }) => {
          const up = send(uploadPath(entry), file, (percent) => patch(row.key, { percent }));
          patch(row.key, { cancel: up.cancel });
          const error = await up.done;
          if (error) return patch(row.key, { error, cancel: undefined });
          // The row stays until the page has the file, so it never blinks away. One refresh at a time: each starts after
          // its own file is saved, so it always brings it.
          refreshed.current = refreshed.current.then(() => revalidator.revalidate()).catch(() => {});
          await refreshed.current;
          drop(row.key);
        }),
    );
  }

  const hasFiles = (e: DragEvent) => e.dataTransfer.types.includes("Files");
  return {
    entry,
    files,
    sending,
    input,
    writer,
    add,
    drop,
    full,
    pick: () => input.current?.click(),
    shown: files.length > 0 || sending.length > 0,
    /** For the entry's own box: a file dropped anywhere on it is added. */
    dropProps: writer
      ? {
          "data-drop": over || undefined,
          onDragOver: (e: DragEvent) => {
            if (!hasFiles(e)) return;
            e.preventDefault();
            setOver(true);
          },
          onDragLeave: (e: DragEvent) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
          },
          onDrop: (e: DragEvent) => {
            if (!hasFiles(e)) return;
            e.preventDefault();
            setOver(false);
            void add([...e.dataTransfer.files]);
          },
        }
      : {},
  };
}

type Files = ReturnType<typeof useEntryFiles>;

/** "Add a file" in the entry's ⋯ menu: the picker, or a small form without JavaScript. */
export function AddFileMenuItem({ files }: { files: Files }) {
  const live = useHydrated();
  if (!files.writer || files.full) return null;
  if (live) {
    return (
      <button
        type="button"
        className="menu-item"
        onClick={(e) => {
          files.pick();
          closeMenuOf(e.currentTarget);
        }}
      >
        Add a file
      </button>
    );
  }
  return (
    <MenuSub label="Add a file">
      <form method="post" action={uploadPath(files.entry)} encType="multipart/form-data" className="grid gap-2">
        <input type="file" name="file" required accept={FILE_ACCEPT} aria-label="File" className="min-w-0" />
        <button className="btn btn-ghost btn-sm w-fit">Add file</button>
      </form>
    </MenuSub>
  );
}

/** The files themselves, what is on its way, and for writers the way to add another once there is one. */
export function EntryFiles({ files, className = "" }: { files: Files; className?: string }) {
  const live = useHydrated();
  return (
    <>
      {files.writer && live && (
        <input
          ref={files.input}
          type="file"
          multiple
          // Out of sight, not display: none, which some versions of Safari won't open a picker for.
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          accept={FILE_ACCEPT}
          onChange={(e) => {
            const picked = [...(e.currentTarget.files ?? [])];
            e.currentTarget.value = ""; // the same file can be picked again
            void files.add(picked);
          }}
        />
      )}
      {files.shown && (
        <div className={`entry-files ${className}`}>
          <FileList entry={files.entry} canRemove={files.writer} />
          {files.sending.length > 0 && (
            <ul aria-label="Files being added">
              {files.sending.map((s) => (
                <FileRow
                  key={s.key}
                  name={<span className="file-name">{s.name}</span>}
                  about={
                    s.error ? (
                      <span role="alert" className="text-danger">
                        {s.error}
                      </span>
                    ) : (
                      <progress max={100} value={s.percent} aria-label={`Adding ${s.name}`} />
                    )
                  }
                >
                  <button
                    type="button"
                    className="btn-icon"
                    aria-label={`${s.error ? "Dismiss" : "Stop adding"} ${s.name}`}
                    title={s.error ? "Dismiss" : "Stop"}
                    onClick={() => {
                      s.cancel?.();
                      files.drop(s.key);
                    }}
                  >
                    <Icon name="close" />
                  </button>
                </FileRow>
              ))}
            </ul>
          )}
          {files.writer && live && !files.full && (
            <button type="button" className="add-link" onClick={files.pick}>
              <span aria-hidden="true">+</span> Add a file
            </button>
          )}
          {/* Full: say why there is no way to add, unless a refused file is already saying it. */}
          {files.writer && files.full && !files.sending.some((s) => s.error === FILE_ERRORS.full) && <p className="hint py-1">{FILE_FULL_NOTE}</p>}
        </div>
      )}
    </>
  );
}

function FileRow({ name, about, children }: { name: ReactNode; about: ReactNode; children?: ReactNode }) {
  return (
    <li className="file-row">
      <Icon name="file" />
      <span className="file-text">
        {name}
        <span className="file-about">{about}</span>
      </span>
      {children}
    </li>
  );
}

function FileList({ entry, canRemove }: { entry: Target; canRemove: boolean }) {
  if (!entry.attachments?.length) return null;
  return (
    <ul aria-label="Files">
      {entry.attachments.map((f) => (
        <FileRow
          key={f.id}
          name={
            <a href={`/l/${encodeURIComponent(entry.list_id)}/files/${encodeURIComponent(f.id)}`} rel="nofollow" className="file-name link">
              <bdi>{f.filename}</bdi>
              <span className="sr-only"> (downloads)</span>
            </a>
          }
          about={`${fileKind(f.content_type)} · ${fileSize(f.size_bytes)}`}
        >
          {canRemove && <RemoveFile file={f} />}
        </FileRow>
      ))}
    </ul>
  );
}

function RemoveFile({ file }: { file: Attachment }) {
  const fetcher = useFetcher<IntentResult>();
  const ref = useCloseOnDone(fetcher);
  const busy = fetcher.state !== "idle";
  return (
    <Menu label={`Remove ${file.filename}`} iconTrigger trigger={<Icon name="close" />} triggerClass="btn-icon">
      <fetcher.Form method="post" ref={ref} className="grid gap-2 p-3">
        <input type="hidden" name="intent" value="delete-file" />
        <input type="hidden" name="file_id" value={file.id} />
        <p className="break-words text-[0.9rem]">
          Remove “<bdi>{file.filename}</bdi>”?
        </p>
        <button className="btn btn-danger btn-sm w-fit" disabled={busy}>
          {busy ? "Removing…" : "Remove file"}
        </button>
        {fetcher.data?.error && (
          <p className="form-error" role="alert">
            {fetcher.data.error}
          </p>
        )}
      </fetcher.Form>
    </Menu>
  );
}
