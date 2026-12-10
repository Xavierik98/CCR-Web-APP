import { timingSafeEqual } from "node:crypto";

// Tâches planifiées : seul un appel portant le secret est accepté (Vercel
// l'envoie de lui-même dans « Authorization: Bearer … » quand CRON_SECRET
// existe ; la base l'envoie dans « x-cron-token »). Plus aucun repli sur
// l'en-tête « user-agent », qui s'imite trop facilement.
const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

export function cronAuthorized(request: Request, opts: { allowToken?: boolean } = {}) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization") ?? "";
  if (secret && same(auth, `Bearer ${secret}`)) return true;
  const token = process.env.ANNOUNCE_CRON_TOKEN;
  if (opts.allowToken && token && same(request.headers.get("x-cron-token") ?? "", token)) return true;
  return false;
}
