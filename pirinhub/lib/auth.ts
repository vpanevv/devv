import { cookies } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { createHash, timingSafeEqual } from "node:crypto";
import { preview, query } from "./db";
const cookie = "pirin-admin";
const localId = "00000000-0000-4000-8000-000000000001";
const digest = (s: string) => createHash("sha256").update(s).digest();
const localToken = () =>
  digest("local-" + process.env.PREVIEW_PASSWORD).toString("hex");
function client(accessToken?: string) {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      ...(accessToken ? { accessToken: async () => accessToken } : {}),
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    },
  );
}
export async function user(token?: string) {
  const jwt = token || (await cookies()).get(cookie)?.value;
  if (!jwt) return null;
  if (preview)
    return process.env.PREVIEW_PASSWORD &&
      timingSafeEqual(digest(jwt), digest(localToken()))
      ? localId
      : null;
  const { data } = await client().auth.getUser(jwt);
  return (
    data.user &&
    (await query("select id from admin_users where id=$1", [data.user.id]))[0]
      ?.id
  );
}
export async function login(email: string, password: string) {
  const jwt = preview
    ? process.env.PREVIEW_PASSWORD &&
      timingSafeEqual(digest(password), digest(process.env.PREVIEW_PASSWORD))
      ? localToken()
      : null
    : (await client().auth.signInWithPassword({ email, password })).data.session
        ?.access_token;
  if (!jwt || !(await user(jwt))) return false;
  (await cookies()).set(cookie, jwt, {
    httpOnly: true,
    secure: !preview,
    sameSite: "strict",
    maxAge: 3500,
    path: "/",
  });
  return true;
}
export async function logout() {
  (await cookies()).delete(cookie);
}

export async function uploadBucket() {
  const jwt = (await cookies()).get(cookie)?.value;
  if (!jwt) throw new Error("Missing admin session");
  return client(jwt).storage.from("business-images");
}
