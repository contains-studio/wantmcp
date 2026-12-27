import { LINKS_CHECKED, type Connection } from "~/lib/connections";

/** Provider pages are public instructions or a sign-in destination, never an invitation or a key. */
export function ConnectionLinks({ connection, skipFirst = false }: { connection: Connection; skipFirst?: boolean }) {
  return (
    <div className="app-links grid min-w-0 justify-items-start text-[0.9rem]">
      {connection.links.slice(skipFirst ? 1 : 0).map(([label, url]) => (
        <a key={url} data-guide-event="guide_setup" href={url} className="link tap-44 flex min-h-11 items-center text-ink-2" target="_blank" rel="noopener noreferrer">
          {label}<span className="sr-only"> (opens in a new tab)</span>
        </a>
      ))}
      <p className="mt-1 text-[0.8rem] text-ink-3">Links checked {LINKS_CHECKED}.</p>
    </div>
  );
}

export function InstallLink({ link }: { link: { label: string; href: string } | null }) {
  if (!link) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
      <a data-guide-event="guide_install" className="btn btn-sm" href={link.href} rel="noreferrer">{link.label}</a>
      <span className="text-sm text-ink-2">Requires the desktop app. Review before adding.</span>
    </div>
  );
}
