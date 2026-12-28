/** The /for pages' content: one static file per persona in content/personas, loaded at build time. */
import { isPersonaFile, personaPath, type Persona } from "./personas";

const modules = import.meta.glob<{ default: Persona }>("../../content/personas/*.ts", { eager: true });

export const PERSONAS: Persona[] = Object.entries(modules)
  .filter(([path]) => isPersonaFile(path.split("/").at(-1)!))
  .map(([, m]) => m.default)
  .sort((a, b) => a.order - b.order);

export function personaBySlug(slug: string | undefined): Persona | undefined {
  return PERSONAS.find((p) => p.slug === slug);
}

/** The page at an address: /for/<slug>, or a page's own address (/compare, /compare/todoist). */
export function personaByPath(pathname: string): Persona | undefined {
  return PERSONAS.find((p) => personaPath(p) === pathname);
}
