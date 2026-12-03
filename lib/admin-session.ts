import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE, isAdminToken } from "@/lib/admin-auth";

// Every admin page and server action calls this, as well as the middleware check.
export async function requireAdmin() {
  const jar = await cookies();
  if (!(await isAdminToken(jar.get(ADMIN_COOKIE)?.value))) redirect("/organiser/login");
}
