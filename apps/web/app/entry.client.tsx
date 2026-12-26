import { startTransition, StrictMode } from "react";
import { hydrateRoot } from "react-dom/client";
import { HydratedRouter } from "react-router/dom";
import { cleanMoveUrl } from "./lib/canonical";

// A network redirect to the clean address could hit the browser's cached redirect back to the old site.
const clean = cleanMoveUrl(new URL(location.href));
if (clean) history.replaceState(history.state, "", clean);

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <HydratedRouter />
    </StrictMode>,
  );
});
