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
  intro: string;
  mine: PairExample;
  friends: PairExample;
  faq: [string, string];
}

export type PairBatch = Partial<Record<PairKey, PairCopy>>;
