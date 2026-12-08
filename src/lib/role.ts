export type Role = "runner" | "cafe";

const STORAGE_KEY = "pacedrop.role";

export const ROLE_HOME: Record<Role, string> = {
  runner: "/corredor",
  cafe: "/cafeteria",
};

export const isRole = (value: unknown): value is Role =>
  value === "runner" || value === "cafe";

export function rememberRole(role: Role) {
  window.localStorage.setItem(STORAGE_KEY, role);
}

export function takeChosenRole(): Role | null {
  const stored = window.localStorage.getItem(STORAGE_KEY);
  window.localStorage.removeItem(STORAGE_KEY);
  return isRole(stored) ? stored : null;
}
