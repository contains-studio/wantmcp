import { useState } from "react";
import { useFetcher } from "react-router";
import { DEFAULT_ICON, HANDSHAKES, ICON_BACKGROUNDS, type AppIcon } from "~/lib/app-icon";
import { useRootData } from "~/lib/hooks";

/** A browser preference. Personal icons never appear in a link preview or a collaborator's account. */
export function AppIconPicker({ standalone = false }: { standalone?: boolean }) {
  const { icon } = useRootData();
  const [draft, setDraft] = useState<AppIcon>(icon);
  const save = useFetcher<{ ok?: boolean; error?: string }>();
  const busy = save.state !== "idle";
  const [pair, color] = draft.split("-");
  const heading = standalone ? <h1 className="display text-[2rem]" id="icon-heading">App icon</h1>
    : <h2 className="text-xl font-semibold" id="icon-heading">App icon</h2>;
  return (
    <section id="app-icon" aria-labelledby="icon-heading" className="card scroll-mt-24 grid gap-5 p-5 sm:p-6">
      <div className="flex items-center gap-4">
        <img className="shrink-0" src={`/icons/${draft}.svg`} width={80} height={80} alt="" />
        <div>
          {heading}
          <p className="hint mt-1">Choose the icon for this browser. Shared links keep the ShareList icon.</p>
        </div>
      </div>
      <save.Form method="post" action="/theme" className="grid gap-5" aria-busy={busy}>
        <input type="hidden" name="intent" value="app-icon" />
        <input type="hidden" name="return" value={standalone ? "icon" : "account"} />
        <fieldset disabled={busy} className="min-w-0">
          <legend className="label mb-2">Handshake</legend>
          <div className="icon-options">
            {HANDSHAKES.map(([id, name]) => (
              <label key={id} className="icon-option">
                <input type="radio" name="pair" value={id} checked={id === pair}
                  onChange={() => setDraft((old) => `${id}-${old.split("-")[1]}` as AppIcon)} />
                <img src={`/icons/${id}-${color}.svg`} width={52} height={52} alt="" />
                <span>{name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset disabled={busy} className="min-w-0">
          <legend className="label mb-2">Background</legend>
          <div className="icon-options icon-colors">
            {ICON_BACKGROUNDS.map(([id, name, fill]) => (
              <label key={id} className="icon-option">
                <input type="radio" name="background" value={id} checked={id === color}
                  onChange={() => setDraft(`${pair}-${id}` as AppIcon)} />
                <span className="icon-swatch" style={{ background: fill }} aria-hidden="true" />
                <span>{name}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-center gap-3">
          <button className="btn btn-want" disabled={busy}>{busy ? "Saving…" : "Save icon"}</button>
          <button type="submit" name="reset" value="yes" className="link tap-44" disabled={busy}
            onClick={() => setDraft(DEFAULT_ICON)}>Use default</button>
          <span className={save.data?.error ? "form-error" : "hint"} role="status">
            {!busy && (save.data?.error ?? (save.data?.ok && icon === draft ? "Icon saved." : ""))}
          </span>
        </div>
      </save.Form>
    </section>
  );
}
