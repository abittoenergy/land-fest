export type Role = "consultant" | "buyer";

export const SITE_URL = "https://phlandfest.com";
export const WA_GROUP =
  "https://chat.whatsapp.com/JQks5UwvCykFHu9mExGQzf?s=cl&p=i&iam=2";

export const registerPath = (role: Role) => `/${role}`;
export const registerUrl = (role: Role) => `${SITE_URL}${registerPath(role)}`;

export function roleFromLocation(loc: Pick<Location, "pathname" | "search"> = window.location): Role | null {
  const path = loc.pathname.replace(/\/+$/, "") || "/";
  if (path === "/consultant" || path === "/register/consultant") return "consultant";
  if (path === "/buyer" || path === "/register/buyer") return "buyer";
  const as = new URLSearchParams(loc.search).get("as") || new URLSearchParams(loc.search).get("role");
  if (as === "consultant" || as === "buyer") return as;
  return null;
}

export function isAdminPath(path: string) {
  const p = path.replace(/\/+$/, "") || "/";
  return p === "/admin" || p.startsWith("/admin/");
}

export function isRegisterPath(path: string) {
  const p = path.replace(/\/+$/, "") || "/";
  return (
    p === "/consultant" ||
    p === "/buyer" ||
    p === "/register/consultant" ||
    p === "/register/buyer"
  );
}
