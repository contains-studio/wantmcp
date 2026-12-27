import type { ListFormat } from "./types";
import type { NamedApp } from "./sharing-apps.server.ts";

export type PairKey = `${NamedApp}-and-${NamedApp}`;

export interface PairExample {
  title: string;
  format: ListFormat;
  items: [string, string];
  prompts: [string, string];
  result: string;
}

export interface PairCopy {
  /** The example described in the introduction. Guests always see their friend's steps first. */
  lead: "mine" | "friends";
  intro: string;
  mine: PairExample;
  friends: PairExample;
  faq: [string, string];
}

export type PairBatch = Partial<Record<PairKey, PairCopy>>;
