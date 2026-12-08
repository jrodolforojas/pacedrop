export type Role = "runner" | "cafe";

export const ROLE_HOME: Record<Role, string> = {
  runner: "/corredor",
  cafe: "/cafeteria",
};

export const OTHER_ROLE: Record<Role, Role> = {
  runner: "cafe",
  cafe: "runner",
};

export const ROLE_LABEL: Record<Role, string> = {
  runner: "corredor",
  cafe: "cafetería",
};

export const isRole = (value: unknown): value is Role =>
  value === "runner" || value === "cafe";
