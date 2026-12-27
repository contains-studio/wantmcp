import { guideEvent } from "~/lib/guide-analytics";
import { Link } from "react-router";
import { BrandArt } from "~/components/BrandLogo";
import { ConnectionLinks, InstallLink } from "~/components/ConnectionLinks";
import { CopyButton } from "~/components/CopyButton";
import { agentMark } from "~/lib/brands";
import { useHydrated } from "~/lib/hooks";
import type { connectionCard } from "~/lib/sharing.server";

type App = NonNullable<ReturnType<typeof connectionCard>>;

export function AppName({ name }: { name: string }) {
  const mark = agentMark(name);
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      {mark && <span className="inline-flex shrink-0 text-[1.25em]" aria-hidden="true"><BrandArt art={mark} /></span>}
      {name}
    </span>
  );
}

export function Setup({ app, mcp, compact = false }: { app: App; mcp: string; compact?: boolean }) {
  const hydrated = useHydrated();
  return (
    <div className="grid min-w-0 gap-3" data-setup-app={app.id}>
      <p>{app.setup}</p>
      {!app.manual && (
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <code className="min-w-0 flex-1 select-all break-all font-mono text-[0.84rem]">{mcp}</code>
          {hydrated && <CopyButton onCopied={() => guideEvent("guide_url_copy", undefined, app.id)} text={mcp} label="Copy URL" ariaLabel={`Copy URL for ${app.name}`} className="btn btn-sm" />}
        </div>
      )}
      <InstallLink link={app.install} />
      <ConnectionLinks connection={app} skipFirst={compact} />
      {!app.manual && <Link data-guide-event="guide_setup" to={app.steps} className="link flex min-h-11 w-fit items-center text-sm">
        {app.id === "other" ? "ShareList setup for other MCP apps" : `ShareList setup for ${app.name}`}
      </Link>}
    </div>
  );
}
