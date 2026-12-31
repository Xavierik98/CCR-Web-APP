import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ACTIVITY_COOKIE, ACTIVITY_COOKIE_OPTIONS } from "./lib/activity";

const INACTIVITY_MS = 15 * 60 * 1000;

const PUBLIC_PATHS = ["/login", "/auth", "/ma-fiche", "/ma-photo/", "/pointage", "/agenda/", "/api/cron/", "/api/soutien", "/api/message", "/api/whatsapp", "/api/actualites", "/api/engagement", "/api/certificats/", "/api/passkey/login/", "/api/push/ouvert"];

// Rafraîchit la session Supabase à chaque requête et renvoie vers la page de
// connexion toute personne non connectée. Les droits fins (rôles) sont
// vérifiés ensuite dans chaque page, côté serveur.
export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? process.env.SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
    process.env.SUPABASE_ANON_KEY;
  const isPublic = PUBLIC_PATHS.some((p) => request.nextUrl.pathname.startsWith(p));

  if (!url || !key) {
    return isPublic
      ? NextResponse.next()
      : NextResponse.redirect(new URL("/login", request.url));
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (toSet) => {
        for (const { name, value } of toSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of toSet) {
          // Témoins de session : HTTPS uniquement en ligne, jamais envoyés depuis un autre site.
          response.cookies.set(name, value, { ...options, sameSite: "lax", secure: process.env.NODE_ENV === "production" && !!process.env.VERCEL, path: "/" });
        }
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  if (!data.user && !isPublic) {
    return NextResponse.redirect(new URL("/login", request.url));
  }
  // Déconnexion automatique après 15 minutes sans activité sur cet appareil.
  // La vérification des notifications tourne seule en arrière-plan : elle ne
  // compte pas comme activité.
  if (data.user && !isPublic) {
    const last = Number(request.cookies.get(ACTIVITY_COOKIE)?.value ?? 0);
    if (request.nextUrl.pathname === "/api/notifications") {
      return last && Date.now() - last > INACTIVITY_MS ? NextResponse.json({ items: [] }, { status: 401 }) : response;
    }
    if (last && Date.now() - last > INACTIVITY_MS) {
      await supabase.auth.signOut();
      const out = NextResponse.redirect(new URL("/login", request.url));
      for (const c of response.cookies.getAll()) out.cookies.set(c);
      out.cookies.delete(ACTIVITY_COOKIE);
      return out;
    }
    response.cookies.set(ACTIVITY_COOKIE, String(Date.now()), ACTIVITY_COOKIE_OPTIONS);
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.png|icons/|logo-ccr-famille.png|sw.js|hors-ligne.html|manifest.webmanifest).*)"],
};
