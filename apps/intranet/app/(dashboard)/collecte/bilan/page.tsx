import { prisma } from "@ccr/database";
import { CollecteTabs } from "@/components/collecte-tabs";
import { PrintButton } from "@/components/print-button";
import { PageHeader, Table } from "@/components/ui";
import { requireAccess } from "@/lib/auth";
import { lastMonths, mad, monthLabel, monthRange } from "@/lib/finance";

// Bilan mensuel : ce qui est entré (offrandes des rassemblements, engagements
// mensuels reçus) et ce qui est sorti (dépenses), sur les six derniers mois.
export default async function BilanPage() {
  await requireAccess("collecte");
  const months = lastMonths(6);
  const rows = await Promise.all(
    months.map(async (m) => {
      const range = monthRange(m);
      const [c, p, e] = await Promise.all([
        prisma.serviceCollection.aggregate({ where: { date: range }, _sum: { offering: true, tithe: true, other: true } }),
        prisma.pledgePayment.aggregate({ where: { month: m }, _sum: { amount: true } }),
        prisma.expense.aggregate({ where: { spentAt: range }, _sum: { amount: true } }),
      ]);
      const offrandes = Number(c._sum.offering ?? 0) + Number(c._sum.other ?? 0);
      const dimes = Number(c._sum.tithe ?? 0);
      const engagements = Number(p._sum.amount ?? 0);
      const depenses = Number(e._sum.amount ?? 0);
      return { m, offrandes, dimes, engagements, depenses, solde: offrandes + dimes + engagements - depenses };
    }),
  );
  return (
    <>
      <div className="print:hidden">
        <PageHeader title="Trésorerie" subtitle="Bilan des six derniers mois : entrées et sorties." />
        <CollecteTabs current="bilan" />
      </div>
      <Table head={["Mois", "Offrandes et dons", "Dîmes", "Engagements mensuels", "Dépenses", "Solde du mois"]}>
        {rows.map((r) => (
          <tr key={r.m}>
            <td className="px-4 py-3 font-semibold capitalize">{monthLabel(r.m)}</td>
            <td className="whitespace-nowrap px-4 py-3">{mad(r.offrandes)}</td>
            <td className="whitespace-nowrap px-4 py-3">{mad(r.dimes)}</td>
            <td className="whitespace-nowrap px-4 py-3">{mad(r.engagements)}</td>
            <td className="whitespace-nowrap px-4 py-3 text-ccr-magenta">{mad(r.depenses)}</td>
            <td className={`whitespace-nowrap px-4 py-3 font-bold ${r.solde < 0 ? "text-ccr-magenta" : ""}`}>{mad(r.solde)}</td>
          </tr>
        ))}
      </Table>
      <p className="mt-3 text-xs text-ccr-ink/50 print:hidden">
        Les engagements ponctuels (collectes exceptionnelles) ne sont pas datés au mois : ils restent suivis dans « Campagnes et engagements ».
      </p>
      <div className="mt-4 print:hidden"><PrintButton /></div>
    </>
  );
}
