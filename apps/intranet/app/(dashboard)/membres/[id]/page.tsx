import { NATIONALITIES } from "@/lib/nationalities";
import { prisma } from "@ccr/database";
import { QuartierField } from "@ccr/ui/src/quartier-field";
import { DepartmentRoleFields } from "@/components/department-role-fields";
import { isDerivedFunction } from "@/lib/posts";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckedField } from "@ccr/ui/src/checked-field";
import { Badge, Button, Card, Field, Input, Notice, PageHeader, Select, Textarea, fieldClass } from "@/components/ui";

const ERREURS: Record<string, string> = {
  nom: "Le nom ou le prénom n'est pas conforme : au moins 2 lettres, sans chiffres ni symboles.",
  telephone: "Le numéro de téléphone n'est pas conforme. Ex. : +212 6XX XX XX XX",
  email: "L'adresse e-mail n'est pas conforme. Exemple : prenom.nom@gmail.com",
  comptes: "Ces deux fiches ont chacune un accès à l'intranet : retirez d'abord l'accès de trop, puis fusionnez.",
  parent: "Le parent choisi n'existe pas, ou c'est la fiche elle-même.",
};
import { canEdit, requireAccess, ROLE_LABELS } from "@/lib/auth";
import { PhotoQuick } from "@/components/photo-quick";
import { setMemberPhoto } from "../../badges/actions";
import { TITLES,
  CATEGORY_LABELS,
  MARITAL_LABELS,
  PROFESSIONAL_LABELS,
  STATUS_LABELS,
  formatDate,
  fullName,
  toDateInput,
} from "@/lib/labels";
import { CHURCH_FUNCTIONS, findDuplicates } from "@/lib/members";
import { deleteUser, saveUser } from "../../utilisateurs/actions";
import { addMembership, deleteMember, mergeInto, removeMembership, saveMember } from "../actions";

export default async function MembrePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ enregistre?: string; erreur?: string; fusionne?: string; revoque?: string; doublon?: string; homonyme?: string }>;
}) {
  const user = await requireAccess("membres");
  const editable = canEdit(user.role, "membres");
  const isSuperAdmin = user.role === "SUPER_ADMIN";
  const { id } = await params;
  const { enregistre, erreur, fusionne, revoque, doublon, homonyme } = await searchParams;
  const isNew = id === "nouveau";
  if (isNew && !editable) notFound();

  const [member, groups, departments, adults] = await Promise.all([
    isNew
      ? null
      : prisma.member.findUnique({
          where: { id },
          include: {
            memberships: { include: { department: true }, orderBy: { department: { name: "asc" } } },
            attendances: { include: { event: true }, orderBy: { event: { startAt: "desc" } }, take: 5 },
            user: true,
            _count: { select: { attendances: true } },
          },
        }),
    prisma.group.findMany({ orderBy: { name: "asc" } }),
    prisma.department.findMany({ orderBy: { name: "asc" } }),
    // Parents possibles d'un enfant : les adultes de la communauté.
    prisma.member.findMany({ where: { OR: [{ category: null }, { category: { not: "CHILD" } }], membershipStatus: "ACTIVE" }, orderBy: [{ lastName: "asc" }, { firstName: "asc" }], select: { id: true, firstName: true, lastName: true } }),
  ]);
  if (!isNew && !member) notFound();

  const duplicates = member && editable ? await findDuplicates(member, member.id) : [];
  const others = member && editable
    ? await prisma.member.findMany({
        where: { NOT: { id: member.id } },
        orderBy: { firstName: "asc" },
        select: { id: true, firstName: true, lastName: true },
      })
    : [];
  const customFunctions = member?.functions.filter((f) => !CHURCH_FUNCTIONS.includes(f) && !isDerivedFunction(f)) ?? [];
  const posts = member?.functions.filter(isDerivedFunction) ?? [];
  const retour = member ? `/membres/${member.id}` : "/membres";

  return (
    <>
      <PageHeader
        title={member ? fullName(member) : "Nouveau membre"}
        subtitle={member ? `${member._count.attendances} présence(s) enregistrée(s)` : undefined}
        back={{ href: "/membres", label: "Tous les membres" }}
      />
      {enregistre ? <Notice>Modifications enregistrées.</Notice> : null}
      {fusionne ? <Notice>Fiches fusionnées : présences, départements et engagements regroupés ici.</Notice> : null}
      {revoque ? <Notice>Accès à l&rsquo;intranet révoqué.</Notice> : null}
      {erreur && ERREURS[erreur] ? <Notice tone="magenta">{ERREURS[erreur]}</Notice> : null}
      {doublon ? <Notice>Cette personne semble déjà enregistrée (même nom, téléphone ou e-mail) : voici sa fiche. Aucune nouvelle fiche n&rsquo;a été créée. Si c&rsquo;est bien quelqu&rsquo;un d&rsquo;autre, <Link href="/membres/nouveau?homonyme=1" className="font-semibold underline">créez une fiche distincte</Link>.</Notice> : null}
      {!editable ? <Notice>Consultation seule : votre rôle ne permet pas de modifier les fiches.</Notice> : null}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <Card>
          <form action={saveMember}>
            {isNew && homonyme ? <input type="hidden" name="forcer" value="1" /> : null}
            <fieldset disabled={!editable} className="grid gap-4 sm:grid-cols-2">
              {member ? <input type="hidden" name="id" value={member.id} /> : null}
              <CheckedField kind="name" label="Nom(s)" name="lastName" required={false} defaultValue={member?.lastName} inputClassName={fieldClass} />
              <CheckedField kind="name" label="Prénom(s)" name="firstName" defaultValue={member?.firstName} inputClassName={fieldClass} />
              <Field label="Titre (facultatif)">
                <Select name="title" defaultValue={member?.title ?? ""} empty="Aucun" options={TITLES.map((t) => [t, t])} />
              </Field>
              <div className="si-adulte sm:col-span-2 grid gap-4 sm:grid-cols-2">
                <CheckedField kind="phone" label="Téléphone" name="phone" required={false} defaultValue={member?.phone} inputClassName={fieldClass} />
                <CheckedField kind="email" label="E-mail" name="email" required={false} defaultValue={member?.email} inputClassName={fieldClass} />
              </div>
              <Field label="Catégorie">
                <Select name="category" defaultValue={member?.category ?? ""} empty="À compléter" options={CATEGORY_LABELS} />
              </Field>
              <div className="si-enfant sm:col-span-2 rounded-2xl bg-ccr-sky/10 p-4">
                <p className="text-sm font-semibold">Parent responsable</p>
                <p className="text-xs text-ccr-ink/70">Un enfant n&rsquo;a ni téléphone ni e-mail : on joint son parent. Choisissez-le s&rsquo;il est membre, sinon indiquez son nom et son téléphone.</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <Field label="Parent membre de la communauté">
                    <Select name="guardianId" defaultValue={member?.guardianId ?? ""} empty="Aucun / pas membre" options={adults.filter((a) => a.id !== member?.id).map((a) => [a.id, fullName(a)])} />
                  </Field>
                  <div />
                  <Field label="Ou nom du parent">
                    <Input name="guardianName" defaultValue={member?.guardianName ?? ""} placeholder="Prénom et NOM" />
                  </Field>
                  <CheckedField kind="phone" label="Téléphone du parent" name="guardianPhone" required={false} defaultValue={member?.guardianPhone} inputClassName={fieldClass} />
                </div>
              </div>
              <Field label="Date de naissance">
                <Input name="birthDate" type="date" defaultValue={toDateInput(member?.birthDate)} />
              </Field>
              <div className="si-adulte sm:col-span-2">
              <Field label="Complément d'adresse" hint="Facultatif : rue, résidence, appartement.">
                <Input name="address" defaultValue={member?.address ?? ""} maxLength={220} />
              </Field>
              </div>
              <div className="si-adulte">
              <Field label="Situation matrimoniale">
                <Select name="maritalStatus" defaultValue={member?.maritalStatus ?? ""} empty="À compléter" options={MARITAL_LABELS} />
              </Field>
              </div>
              <Field label="Nationalité">
                <Select name="nationality" defaultValue={member?.nationality ?? ""} empty="À compléter" options={Object.fromEntries(NATIONALITIES.map((n) => [n, n]))} />
              </Field>
              <Field label="Adresse">
                <QuartierField defaultValue={member?.neighborhood} className="mt-1 w-full rounded-xl border border-ccr-ink/15 bg-white px-3 py-2 text-sm outline-none focus:border-ccr-gold" />
              </Field>
              <div className="si-adulte">
              <Field label="Situation professionnelle">
                <Select
                  name="professionalStatus"
                  defaultValue={member?.professionalStatus ?? ""}
                  empty="Non renseignée"
                  options={PROFESSIONAL_LABELS}
                />
              </Field>
              </div>
              <div className="si-adulte">
              <Field label="Groupe de suivi">
                <Select name="groupId" defaultValue={member?.groupId ?? ""} empty="Aucun" options={groups.map((g) => [g.id, g.name])} />
              </Field>
              </div>
              <Field label="Statut">
                <Select name="membershipStatus" defaultValue={member?.membershipStatus ?? "ACTIVE"} options={STATUS_LABELS} />
              </Field>
              <Field label="Date de départ" hint="Pris en compte si le statut est « Parti ».">
                <Input name="departedAt" type="date" defaultValue={toDateInput(member?.departedAt)} />
              </Field>
              <Field label="Motif du départ">
                <Input name="departureReason" defaultValue={member?.departureReason ?? ""} />
              </Field>

              <div className="si-adulte sm:col-span-2">
                <p className="text-sm font-semibold">Fonctions et responsabilités</p>
                <div className="mt-2 grid gap-1 sm:grid-cols-2">
                  {CHURCH_FUNCTIONS.filter((f) => !isDerivedFunction(f)).map((f) => (
                    <label key={f} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        name="functions"
                        value={f}
                        defaultChecked={member?.functions.includes(f)}
                        className="h-4 w-4 accent-ccr-gold"
                      />
                      {f}
                    </label>
                  ))}
                </div>
                <Input
                  aria-label="Autres fonctions"
                  name="functionsOther"
                  defaultValue={customFunctions.join(", ")}
                  placeholder="Autres fonctions, séparées par des virgules"
                  className="mt-3"
                />
                {member ? (
                  <p className="mt-3 rounded-xl bg-ccr-gold/10 px-3 py-2 text-xs text-ccr-ink/75">
                    <span className="font-semibold text-ccr-ink">Poste : {posts.length ? posts.join(", ") : "aucun"}.</span>{" "}
                    Responsable, adjoint ou responsable de groupe se règlent dans « Départements » : la fiche, le badge, le site et les accès suivent tout seuls.
                  </p>
                ) : null}
              </div>

              <div className="sm:col-span-2">
                <Field label="Notes">
                  <Textarea name="notes" rows={5} defaultValue={member?.notes ?? ""} />
                </Field>
              </div>
              {editable ? (
                <div className="sm:col-span-2">
                  <Button type="submit">Enregistrer</Button>
                </div>
              ) : null}
            </fieldset>
          </form>
        </Card>

        {member ? (
          <div className="space-y-6">
            {editable ? (
              <Card>
                <h2 className="font-display text-lg font-bold">Photo</h2>
                <div className="mt-3">
                  <PhotoQuick size="lg" photoUrl={member.photoUrl} initials={`${member.firstName[0] ?? ""}${member.lastName[0] ?? ""}`.toUpperCase()} save={setMemberPhoto.bind(null, member.id)} />
                </div>
              </Card>
            ) : null}
            <Card>
              <h2 className="font-display text-lg font-bold">Départements</h2>
              <ul className="mt-3 space-y-2">
                {member.memberships.map((ms) => (
                  <li key={ms.id} className="flex items-start justify-between gap-2 text-sm">
                    <span>
                      <span className="font-semibold">{ms.department.name}</span>
                      {ms.role ? <span className="block text-ccr-ink/70">{ms.role}</span> : null}
                      <span className="mt-0.5 flex gap-1">
                        {ms.belongs ? <Badge tone="sky">Appartenance</Badge> : null}
                        {ms.serves ? <Badge tone="gold">Service</Badge> : null}
                      </span>
                    </span>
                    {editable ? (
                      <form action={removeMembership}>
                        <input type="hidden" name="id" value={ms.id} />
                        <input type="hidden" name="memberId" value={member.id} />
                        <button type="submit" className="text-xs font-semibold text-ccr-magenta hover:underline">
                          Retirer
                        </button>
                      </form>
                    ) : null}
                  </li>
                ))}
                {member.memberships.length === 0 ? <li className="text-sm text-ccr-ink/70">Aucun département.</li> : null}
              </ul>
              {editable ? (
                <form action={addMembership} className="mt-4 space-y-2 border-t border-ccr-ink/10 pt-4">
                  <input type="hidden" name="memberId" value={member.id} />
                  <DepartmentRoleFields departments={departments.map((d) => ({ id: d.id, name: d.name }))} />
                  <div className="flex flex-wrap gap-4 text-sm">
                    <label className="flex items-center gap-2"><input type="checkbox" name="belongs" className="h-4 w-4 accent-ccr-gold" /> Département d&rsquo;appartenance</label>
                    <label className="flex items-center gap-2"><input type="checkbox" name="serves" defaultChecked className="h-4 w-4 accent-ccr-gold" /> Y sert comme ouvrier</label>
                  </div>
                  <Button type="submit" variant="secondary">Enregistrer le poste</Button>
                </form>
              ) : null}
            </Card>

            {isSuperAdmin ? (
              <Card>
                <h2 className="font-display text-lg font-bold">Accès à l&rsquo;intranet</h2>
                {member.user ? (
                  <>
                    <p className="mt-2 text-sm">
                      <Badge tone="gold">{ROLE_LABELS[member.user.role]}</Badge>{" "}
                      <span className="text-ccr-ink/70">{member.user.email}</span>
                    </p>
                    <form action={saveUser} className="mt-3 flex gap-2">
                      <input type="hidden" name="email" value={member.user.email} />
                      <input type="hidden" name="memberId" value={member.id} />
                      <input type="hidden" name="retour" value={retour} />
                      <Select aria-label="Rôle" name="role" defaultValue={member.user.role} options={ROLE_LABELS} className="mt-0" />
                      <Button type="submit" variant="secondary">OK</Button>
                    </form>
                    {member.user.email !== user.email ? (
                      <form action={deleteUser} className="mt-3">
                        <input type="hidden" name="email" value={member.user.email} />
                        <input type="hidden" name="retour" value={retour} />
                        <button type="submit" className="text-xs font-semibold text-ccr-magenta hover:underline">
                          Révoquer l&rsquo;accès
                        </button>
                      </form>
                    ) : null}
                  </>
                ) : member.email ? (
                  <form action={saveUser} className="mt-3 space-y-2">
                    <input type="hidden" name="memberId" value={member.id} />
                    <input type="hidden" name="retour" value={retour} />
                    <p className="text-sm text-ccr-ink/70">Aucun accès. Donner un rôle à {member.email} :</p>
                    <Select aria-label="Rôle" name="role" defaultValue="READ_ONLY" options={ROLE_LABELS} />
                    <Button type="submit" variant="secondary">Attribuer</Button>
                  </form>
                ) : (
                  <p className="mt-2 text-sm text-ccr-ink/70">Ajoutez un e-mail à la fiche pour pouvoir donner un accès.</p>
                )}
              </Card>
            ) : null}

            {editable ? (
              <Card>
                <h2 className="font-display text-lg font-bold">Fusionner un doublon</h2>
                <p className="mt-1 text-xs text-ccr-ink/70">
                  L&rsquo;autre fiche est supprimée ; ses présences, départements, engagements et informations
                  manquantes sont repris ici.
                </p>
                {duplicates.length > 0 ? (
                  <ul className="mt-3 space-y-1 text-sm">
                    {duplicates.map(({ member: d }) => (
                      <li key={d.id}>
                        <Link href={`/membres/${d.id}`} className="font-semibold hover:text-ccr-magenta">
                          {fullName(d)}
                        </Link>
                        <span className="text-ccr-ink/70"> {d.phone ?? ""}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <form action={mergeInto} className="mt-3 space-y-2">
                  <input type="hidden" name="keepId" value={member.id} />
                  <Select aria-label="Fiche en double à fusionner"
                    name="removeId"
                    empty="Fiche à fusionner dans celle-ci…"
                    defaultValue={duplicates[0]?.member.id ?? ""}
                    options={[
                      ...duplicates.map((d) => [d.member.id, `${fullName(d.member)} (doublon probable)`]),
                      ...others.filter((o) => !duplicates.some((d) => d.member.id === o.id)).map((o) => [o.id, fullName(o)]),
                    ]}
                    required
                  />
                  <label className="flex items-center gap-2 text-xs text-ccr-ink/70">
                    <input type="checkbox" required />
                    Je confirme : c&rsquo;est la même personne
                  </label>
                  <Button type="submit" variant="secondary">Fusionner</Button>
                </form>
              </Card>
            ) : null}

            <Card>
              <h2 className="font-display text-lg font-bold">Dernières présences</h2>
              <ul className="mt-3 space-y-1 text-sm text-ccr-ink/70">
                {member.attendances.map((a) => (
                  <li key={a.id}>{formatDate(a.event.startAt)}</li>
                ))}
                {member.attendances.length === 0 ? <li>Aucune présence.</li> : null}
              </ul>
            </Card>

            {user.role === "SUPER_ADMIN" ? (
              <form action={deleteMember} className="space-y-2">
                <input type="hidden" name="id" value={member.id} />
                <label className="flex items-center gap-2 text-xs text-ccr-ink/70">
                  <input type="checkbox" name="confirm" required />
                  Je confirme la suppression définitive (présences comprises)
                </label>
                <Button type="submit" variant="danger">Supprimer la fiche</Button>
              </form>
            ) : null}
          </div>
        ) : null}
      </div>
    </>
  );
}
