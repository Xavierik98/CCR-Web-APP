import { prisma } from "@ccr/database";
import Link from "next/link";
import { CollecteTabs } from "@/components/collecte-tabs";
import { ConfirmButton } from "@/components/confirm-button";
import { MediaField } from "@/components/media-field";
import { Button, Card, Field, Input, Notice, PageHeader, Select, Table } from "@/components/ui";
import { canEdit, requireAccess } from "@/lib/auth";
import { formatDate } from "@/lib/labels";
import { lastMonths, mad, monthLabel, monthRange } from "@/lib/finance";
import { peopleNames } from "@/lib/people";
import { supabaseEnv } from "@/lib/supabase";
import { deleteExpense, saveExpense } from "../finance-actions";

// Dépenses de la communauté : achats et paiements, avec justificatif, rattachés
// le cas échéant à un état de besoin validé (en tout ou en partie).
export default async function DepensesPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const user = await requireAccess("collecte");
  const editable = canEdit(user.role, "collecte");
  const sp = await searchParams;
  const months = lastMonths(12);
  const month = sp.mois && months.includes(sp.mois) ? sp.mois : months[0];
  const [rows, needs, departments] = await Promise.all([
    prisma.expense.findMany({ where: { spentAt: monthRange(month) }, orderBy: { spentAt: "desc" }, include: { need: { select: { id: true, title: true } }, department: { select: { name: true } } } }),
    prisma.needsStatement.findMany({ where: { status: { in: ["APPROVED", "PARTIAL"] } }, orderBy: { createdAt: "desc" }, include: { department: { select: { name: true } } } }),
    prisma.department.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  const name = await peopleNames(rows.map((r) => r.recordedBy));
  const total = rows.reduce((s, r) => s + Number(r.amount), 0);
  const env = supabaseEnv();
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Africa/Casablanca" });

  return (
    <>
      <PageHeader title="Trésorerie" subtitle="Dépenses effectuées, avec justificatif et état de besoin correspondant." />
      <CollecteTabs current="depenses" />
      {sp.depense ? <Notice>Dépense enregistrée.</Notice> : null}
      {sp.supprime ? <Notice>Dépense supprimée.</Notice> : null}
      {sp.erreur === "depense" ? <Notice tone="magenta">Indiquez la date, le libellé et le montant.</Notice> : null}

      <div className="mb-4 flex gap-1.5 overflow-x-auto pb-1">
        {months.slice(0, 6).map((m) => (
          <Link key={m} href={`/collecte/depenses?mois=${m}`} className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold capitalize ${m === month ? "bg-ccr-ink text-ccr-cream" : "bg-white text-ccr-ink/70 ring-1 ring-ccr-ink/10"}`}>
            {monthLabel(m)}
          </Link>
        ))}
      </div>
      <p className="mb-4 text-sm">Total des dépenses de <span className="capitalize">{monthLabel(month)}</span> : <b className="font-display text-xl">{mad(total)}</b></p>

      <div className={`grid gap-6 ${editable ? "xl:grid-cols-[1.6fr_1fr]" : ""}`}>
        <Table head={editable ? ["Date", "Libellé", "Montant", "État de besoin", "Justificatif", ""] : ["Date", "Libellé", "Montant", "État de besoin", "Justificatif"]}>
          {rows.map((r) => (
            <tr key={r.id}>
              <td className="whitespace-nowrap px-4 py-3">{formatDate(r.spentAt)}</td>
              <td className="px-4 py-3">
                <span className="font-semibold">{r.label}</span>
                <span className="block text-xs text-ccr-ink/50">
                  {[r.paidTo, r.department?.name, `saisi par ${name(r.recordedBy)}`].filter(Boolean).join(", ")}
                </span>
              </td>
              <td className="whitespace-nowrap px-4 py-3 font-semibold">{mad(Number(r.amount))}</td>
              <td className="px-4 py-3 text-sm">{r.need ? <Link href={`/besoins/${r.need.id}`} className="text-ccr-blue hover:underline">{r.need.title}</Link> : ""}</td>
              <td className="px-4 py-3 text-sm">{r.receiptUrl ? <a href={r.receiptUrl} target="_blank" rel="noreferrer" className="text-ccr-blue hover:underline">Voir</a> : ""}</td>
              {editable ? (
                <td className="px-4 py-3">
                  <form action={deleteExpense}>
                    <input type="hidden" name="id" value={r.id} />
                    <ConfirmButton message="Supprimer cette dépense ?" className="text-xs font-semibold text-ccr-magenta hover:underline">Supprimer</ConfirmButton>
                  </form>
                </td>
              ) : null}
            </tr>
          ))}
          {rows.length === 0 ? <tr><td colSpan={6} className="px-4 py-6 text-center text-ccr-ink/50">Aucune dépense pour ce mois.</td></tr> : null}
        </Table>

        {editable ? (
          <Card>
            <h2 className="font-display text-lg font-bold">Enregistrer une dépense</h2>
            <form action={saveExpense} className="mt-4 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Field label="Date"><Input name="spentAt" type="date" defaultValue={today} required /></Field>
                <Field label="Montant (MAD)"><Input name="amount" inputMode="decimal" required /></Field>
              </div>
              <Field label="Libellé"><Input name="label" placeholder="Ex. achat de câbles micro" required /></Field>
              <Field label="Payé à (facultatif)"><Input name="paidTo" placeholder="Fournisseur, prestataire" /></Field>
              <Field label="État de besoin validé (facultatif)">
                <Select name="needId" defaultValue={sp.besoin ?? ""} empty="Aucun" options={needs.map((n) => [n.id, `${n.department.name} : ${n.title}`])} />
              </Field>
              <Field label="Département (si pas d'état de besoin)">
                <Select name="departmentId" empty="Aucun" options={departments.map((d) => [d.id, d.name])} />
              </Field>
              <div>
                <p className="text-sm font-semibold">Justificatif (photo du reçu)</p>
                <MediaField name="receiptUrl" kind="image" defaultValue={null} supabaseUrl={env?.url ?? null} supabaseKey={env?.key ?? null} />
              </div>
              <Button type="submit">Enregistrer la dépense</Button>
            </form>
          </Card>
        ) : null}
      </div>
    </>
  );
}
