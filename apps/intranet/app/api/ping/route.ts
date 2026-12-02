// Appelée pendant que la personne travaille sur une page : le middleware
// renouvelle alors le témoin d'activité.
export function GET() {
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
