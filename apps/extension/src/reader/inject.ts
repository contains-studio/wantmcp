/**
 * Bundled as reader.js and injected only when the person opens the extension on this tab. It defines one function in
 * the extension's isolated world (the page's own scripts can't see it); the popup calls it and gets plain data back.
 */
import { collect } from "./signals.ts";
import { decide } from "./decide.ts";

(globalThis as { __wantmcpRead?: () => unknown }).__wantmcpRead = () => decide(collect(document, String(getSelection() ?? "")));
