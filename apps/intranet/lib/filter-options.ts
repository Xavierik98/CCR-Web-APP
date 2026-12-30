import { prisma } from "@ccr/database";
import type { FilterOptions } from "@/components/member-filter-bar";

// Valeurs réellement présentes en base (nationalités, quartiers), pour ne
// proposer que des filtres qui donnent un résultat.
export async function filterOptions(): Promise<FilterOptions> {
  const [nat, quart, departments] = await Promise.all([
    prisma.member.groupBy({ by: ["nationality"], where: { nationality: { not: null } }, _count: true }),
    prisma.member.groupBy({ by: ["neighborhood"], where: { neighborhood: { not: null } }, _count: true }),
    prisma.department.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  const sort = (a: string, b: string) => a.localeCompare(b, "fr");
  return {
    nationalities: nat.map((n) => n.nationality!).sort(sort),
    quartiers: quart.map((n) => n.neighborhood!).sort(sort),
    departments,
  };
}
