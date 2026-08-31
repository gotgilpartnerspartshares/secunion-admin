import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

export default async function Home() {
  const secret = process.env.ADMIN_SESSION_SECRET;
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const authed = !!secret && (await verifySessionToken(token, secret));

  redirect(authed ? "/dashboard" : "/login");
}
