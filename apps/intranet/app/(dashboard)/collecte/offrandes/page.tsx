import { prisma } from "@ccr/database";
import Link from "next/link";
import { CollecteTabs } from "@/components/collecte-tabs";
import { ConfirmButton } from "@/components/confirm-button";
import { Button, Card, Field, Input, Notice, PageHeader, Select, Table } from "@/components/ui";
import { canEdit, requireAccess } from "@/lib/auth";
import { formatDate } from "@/lib/labels";
import { SERVICE_LABELS, lastMonths, mad, monthLabel, monthRange, serviceForDate } from "@/lib/finance";
import { peopleNames } from "@/lib/people";
import { deleteCollection, saveCollection } from "../finance-actions";

// Offrandes des rassemblements : chaque mardi, vendredi et dimanche, la trésorerie
// enregistre ce qui a été recueilli (offrandes, dîmes, autres dons).
export default async function OffrandesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireAccess("collecte");
  const editable = canEdit(user.role, "collecte");
  const sp = await searchParams;
  const months = lastMonths(12);
  const month = sp.mois && months.includes(sp.mois) ? sp.mois : months[0];
  const rows = await prisma.serviceCollection.findMany({ where: { date: monthRange(month) }, orderBy: { date: "desc" } });
  const name = await peopleNames(rows.map((r) => r.recordedBy));
  const sum = (k: "offering" | "tithe" | "other", list = rows) => list.reduce((s, r) => s + Number(r[k]), 0);
  const total = sum("offering") + sum("tithe") + sum("other");
  const byService = (["SUNDAY", "TUESDAY", "FRIDAY", "OTHER"] as const).map((s) => {
    const list = rows.filter((r) => r.service === s);
    return { s, n: list.length, total: sum("offering", list) + sum("tithe", list) + sum("other", list) };
  });
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" });

  return (
    <>
      <PageHeader title="Trésorerie" subtitle="Offrandes, dîmes et dons recueillis aux rassemblements du mardi, du vendredi et du dimanche." />
      <CollecteTabs current="offrandes" />
      {sp.enregistre ? <Notice>Collecte enregistrée.</Notice> : null}
      {sp.supprime ? <Notice>Collecte supprimée.</Notice> : null}
      {sp.erreur === "montant" ? <Notice tone="magenta">Indiquez la date et au moins un montant.</Notice> : null}

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {months.slice(0, 6).map((m) => (
          <Link key={m} href={`/collecte/offrandes?mois=${m}`} className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold capitalize ${m === month ? "bg-ccr-ink text-ccr-cream" : "bg-white text-ccr-ink/70 ring-1 ring-ccr-ink/10"}`}>
            {monthLabel(m)}
          </Link>
        ))}
      </div>

      <section className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-5">
        <div className="col-span-2 rounded-2xl bg-ccr-ink p-5 text-ccr-cream md:col-span-1">
          <p className="text-sm capitalize text-ccr-cream/60">{monthLabel(month)}</p>
          <p className="font-display text-3xl font-black">{mad(total)}</p>
          <p className="mt-1 text-xs text-ccr-cream/60">Offrandes {mad(sum("offering"))}, dîmes {mad(sum("tithe"))}</p>
        </div>
        {byService.map(({ s, n, total: t }) => (
          <Card key={s}>
            <p className="text-xs text-ccr-ink/60">{SERVICE_LABELS[s].split(" (")[0]}</p>
            <p className="font-display text-2xl font-black">{mad(t)}</p>
            <p className="text-xs text-ccr-ink/50">{n} rassemblement(s)</p>
          </Card>
        ))}
      </section>

      <div className={`grid gap-6 ${editable ? "xl:grid-cols-[1.6fr_1fr]" : ""}`}>
        <Table head={editable ? ["Date", "Rassemblement", "Offrandes", "Dîmes", "Autres", "Total", "Compté par", ""] : ["Date", "Rassemblement", "Offrandes", "Dîmes", "Autres", "Total", "Compté par"]}>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap px-4 py-3">{formatDate(r.date)}</td>
              <td className="px-4 py-3">{r.label ?? SERVICE_LABELS[r.service].split(" (")[0]}</td>
              <td className="whitespace-nowrap px-4 py-3">{mad(Number(r.offering))}</td>
              <td className="whitespace-nowrap px-4 py-3">{mad(Number(r.tithe))}</td>
              <td className="whitespace-nowrap px-4 py-3">{mad(Number(r.other))}</td>
              <td className="whitespace-nowrap px-4 py-3 font-semibold">{mad(Number(r.offering) + Number(r.tithe) + Number(r.other))}</td>
              <td className="px-4 py-3 text-xs text-ccr-ink/60">
                {r.countedBy}
                <span className="block text-ccr-ink/40">Saisi par {name(r.recordedBy)}</span>
              </td>
              {editable ? (
                <td className="px-4 py-3">
                  <form action={deleteCollection}>
                    <input type="hidden" name="id" value={r.id} />
                    <ConfirmButton message="Supprimer cette collecte ?" className="text-xs font-semibold text-ccr-magenta hover:underline">Supprimer</ConfirmButton>
                  </form>
                </td>
              ) : null}
            </tr>
          ))}
          {rows.length === 0 ? (
            <tr><td colSpan={8} className="px-4 py-6 text-center text-ccr-ink/50">Aucune collecte enregistrée pour ce mois.</td></tr>
          ) : null}
        </Table>

        {editable ? (
          <Card>
            <h2 className="font-display text-lg font-bold">Enregistrer une collecte</h2>
            <form action={saveCollection} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Date"><Input name="date" type="date" defaultValue={today} required /></Field>
                <Field label="Rassemblement"><Select name="service" defaultValue={serviceForDate()} options={SERVICE_LABELS} /></Field>
              </div>
              <Field label="Précision (si autre rassemblement)"><Input name="label" placeholder="Ex. Nuit de prière Traversée" /></Field>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Offrandes"><Input name="offering" inputMode="decimal" placeholder="0" /></Field>
                <Field label="Dîmes"><Input name="tithe" inputMode="decimal" placeholder="0" /></Field>
                <Field label="Autres dons"><Input name="other" inputMode="decimal" placeholder="0" /></Field>
              </div>
              <Field label="Compté par" hint="Les personnes présentes au comptage"><Input name="countedBy" /></Field>
              <Field label="Remarque"><Input name="note" /></Field>
              <Button type="submit">Enregistrer</Button>
            </form>
          </Card>
        ) : null}
      </div>
    </>
  );
}
