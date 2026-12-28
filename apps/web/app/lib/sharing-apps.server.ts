import { appSlug } from "./share-paths.ts";
import { ADDITIONAL, CONNECTIONS, type AdditionalId, type ClientId, type Connection } from "./connections.ts";

export type NamedApp = Exclude<ClientId, "other" | "msgblast"> | AdditionalId;
export type Choice = NamedApp | "other" | "none";
// The msgblast preview and the generic fallback have setup instructions but no dedicated sharing page.
const { msgblast: _preview, other: generic, ...picker } = CONNECTIONS;
export const SHARE_APPS: Record<NamedApp, Connection> = { ...picker, ...ADDITIONAL };
export const APP_IDS = Object.keys(SHARE_APPS) as NamedApp[];
export const isNamedApp = (value: string | null | undefined): value is NamedApp => !!value && Object.hasOwn(SHARE_APPS, value);
export const connectionFor = (id: Choice) => id === "none" ? null : id === "other" ? generic : SHARE_APPS[id];
export const setupPath = (id: Exclude<Choice, "none">) => `/connect?app=${appSlug(id)}#steps`;
