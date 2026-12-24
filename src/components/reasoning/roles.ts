import type { Role } from "@/lib/reasoning/types";

export const ROLE_VAR: Record<Role, string> = {
  a: "var(--sem-a)",
  b: "var(--sem-b)",
  projection: "var(--sem-projection)",
  residual: "var(--sem-residual)",
  transform: "var(--sem-transform)",
  neutral: "var(--sem-neutral)",
};

/** Canvas needs resolved colours rather than CSS variables. */
export function readRoles(): Record<Role, string> {
  const cs = getComputedStyle(document.documentElement);
  const g = (n: Role) => cs.getPropertyValue(`--sem-${n}`).trim() || "#888888";
  return { a: g("a"), b: g("b"), projection: g("projection"), residual: g("residual"), transform: g("transform"), neutral: g("neutral") };
}
