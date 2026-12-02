import type { UserSelf } from "./types";
import { api } from "./api.server";

type AppearanceChange = Pick<UserSelf, "account_theme" | "appearance">;

export async function saveAccountAppearance(request: Request, changes: AppearanceChange) {
  const saved = await api<UserSelf>(request, "/me", { method: "PATCH", body: changes });
  return (!changes.account_theme || changes.account_theme === saved.account_theme)
    && (!changes.appearance || changes.appearance === saved.appearance);
}
