// Points d'entrée appelés par le site public (formulaires) : seule l'adresse
// du site est autorisée à les appeler depuis un navigateur.
const ALLOWED = (process.env.PUBLIC_SITE_ORIGINS ?? "https://ccr-famille-public.vercel.app,http://localhost:3200")
  .split(",")
  .map((s) => s.trim());

export function cors(request: Request) {
  const origin = request.headers.get("origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ALLOWED.includes(origin) ? origin : ALLOWED[0],
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

export async function preflight(request: Request) {
  return new Response(null, { status: 204, headers: cors(request) });
}

// Protection contre les envois depuis un autre site (CSRF) : un navigateur
// indique toujours l'origine d'un envoi ; seule celle du site public (ou de
// l'intranet lui-même) est acceptée. Les appels de serveur à serveur n'ont pas
// d'origine et restent acceptés. Corps limité à 20 Ko.
export function rejectRequest(request: Request): Response | null {
  const origin = request.headers.get("origin");
  const self = new URL(request.url).origin;
  if (origin && origin !== self && !ALLOWED.includes(origin)) {
    return Response.json({ ok: false, erreur: "Origine non autorisée." }, { status: 403 });
  }
  const size = Number(request.headers.get("content-length") ?? 0);
  if (size > 20_000) return Response.json({ ok: false, erreur: "Envoi trop volumineux." }, { status: 413, headers: cors(request) });
  return null;
}
