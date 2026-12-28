import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin-auth";

// Whether the visitor is signed in as an organiser. For public pages that show organisers a little more.
export async function isAdmin() {
  return isAdminToken((await cookies()).get(ADMIN_COOKIE)?.value);
}

// Every admin page and server action calls this, as well as the middleware check.
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/organiser/login");
}
