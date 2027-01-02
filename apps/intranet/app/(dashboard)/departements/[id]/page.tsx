import { prisma } from "@ccr/database";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button, Card, Field, Input, Notice, PageHeader, Select, Textarea } from "@/components/ui";
import { canEdit, canOpen, canView, requireAccess } from "@/lib/auth";
import { fullName } from "@/lib/labels";
import { isProtocol } from "@/lib/posts";
import { DAYS, EVENT_TYPES, announcement, canManageDepartment, eventWhen, loadDepartmentEvents, visibleDepartmentIds } from "@/lib/department-programme";
import { intranetRolesFor } from "@/lib/department-roles";
import { leadMessage, loadGroupUrl, loadLeads, planningMessage, upcomingServiceDays } from "@/lib/service-leads";
import { waLink } from "@/lib/whatsapp";
import { NEED_STATUS } from "@/lib/needs";
import { WA_BUTTON, WhatsAppGlyph } from "@/components/whatsapp-glyph";
import { canManageAnnouncements } from "@/lib/announcements";
import { canEditChildren } from "@/lib/children";
import { JoinNotice, JoinRequests } from "@/components/join-requests";
import { canAnswerJoin, joinRequests } from "@/lib/join-requests";
import { departmentLeaders, reachable } from "@/lib/site-contact";
import { MediaField } from "@/components/media-field";
import { supabaseEnv } from "@/lib/supabase";
import {
  addDepartmentEvent,
  addDepartmentMember,
  deleteDepartment,
  deleteDepartmentEvent,
  removeDepartmentMember,
  saveDepartment,
  saveGroupUrl,
  saveMeetingUrl,
  sendMeetingNow,
  setMemberSubgroup,
  setServiceLead,
  updateMembershipRole,
} from "../actions";

export default async function DepartementPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ enregistre?: string; erreur?: string; demande?: string }>;
}) {
  const user = await requireAccess("departements");
  const editable = canEdit(user.role, "departements");
  const { id } = await params;
  const { enregistre, erreur, demande } = await searchParams;

  const [dept, members] = await Promise.all([
    prisma.department.findUnique({
      where: { id },
      include: {
        memberships: { include: { member: true }, orderBy: { member: { firstName: "asc" } } },
        needs: { orderBy: { createdAt: "desc" }, take: 5 },
      },
    }),
    prisma.member.findMany({
      where: { membershipStatus: "ACTIVE" },
      orderBy: { firstName: "asc" },
      select: { id: true, firstName: true, lastName: true },
    }),
  ]);
  if (!dept) notFound();
  const visible = await visibleDepartmentIds(user);
  if (visible !== "all" && !visible.includes(dept.id)) redirect("/departements");
  const seeMembers = canView(user.role, "membres");
  const canAskNeeds = (await canOpen(user, "besoins")) && (visible === "all" || visible.includes(dept.id));
  const manage = await canManageDepartment(user, dept.id);
  const answers = await canAnswerJoin(user, dept.id);
  const [demandes, leaders] = answers ? await Promise.all([joinRequests([dept.name]), departmentLeaders(dept.id)]) : [[], []];
  const siteLeader = leaders.find((l) => reachable(l.phone));
  const { events: allEvents, available } = await loadDepartmentEvents(dept.id);
  const events = allEvents.filter((e) => !e.subgroupId);
  const [subgroups, setting] = await Promise.all([
    prisma.departmentSubgroup.findMany({ where: { departmentId: dept.id }, orderBy: { name: "asc" } }),
    prisma.departmentSetting.findUnique({ where: { departmentId: dept.id }, select: { meetingUrl: true, announceGroupUrl: true } }),
  ]);
  const leaderNames = new Map(
    (await prisma.member.findMany({ where: { id: { in: subgroups.map((g) => g.leaderMemberId).filter((x): x is string => !!x) } }, select: { id: true, firstName: true, lastName: true } })).map((m) => [m.id, fullName(m)]),
  );
  const isEcodim = /ecodim|écodim/i.test(dept.name);
  // Leads des rassemblements : départements dont l'équipe compte des chantres ou leads.
  const hasLeads = /louange|glad/i.test(dept.name) || dept.memberships.some((m) => m.role === "Chantre" || m.role === "Lead");
  const serviceDays = hasLeads ? upcomingServiceDays(6) : [];
  const [{ byDay: leads, available: leadsAvailable }, groupUrl] = await Promise.all([
    loadLeads(dept.id, serviceDays.map((s) => s.day)),
    loadGroupUrl(dept.id),
  ]);
  const roleOptions = (current: string | null) =>
    [...new Set([...intranetRolesFor(dept.name), ...(current ? [current] : [])])].map((r) => [r, r] as [string, string]);
  // Les enfants (Écodim) sont listés à part de l'équipe qui les encadre.
  const enfants = dept.memberships.filter((m) => m.member.category === "CHILD" || m.role === "Enfant");
  const equipe = dept.memberships.filter((m) => !enfants.includes(m));
  const isCom = /communication|media/i.test(dept.name) && (await canManageAnnouncements(user));
  const kidsEditable = /codim/i.test(dept.name) && (await canEditChildren(user));

  return (
    <>

      <PageHeader
        title={dept.name}
        subtitle={`${equipe.length} dans l'équipe${enfants.length ? `, ${enfants.length} enfant(s)` : ""}`}
        back={{ href: "/departements", label: visible === "all" ? "Départements et groupes" : "Mon département" }}
      />
      {enregistre ? <Notice>Modifications enregistrées.</Notice> : null}
      {erreur === "groupe" ? <Notice tone="magenta">Le lien doit être un lien d&rsquo;invitation WhatsApp (https://chat.whatsapp.com/…).</Notice> : null}
      {erreur === "lien" ? <Notice tone="magenta">Collez un lien complet commençant par https:// (lien Zoom du rassemblement), puis enregistrez-le.</Notice> : null}
      {erreur === "programme" ? <Notice tone="magenta">Événement incomplet : intitulé, jour et heure de début sont obligatoires.</Notice> : null}

      <JoinNotice result={demande} />

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="min-w-0 space-y-6">
        {answers ? (
          <JoinRequests
            requests={demandes.map((m) => ({ ...m, departmentId: dept.id }))}
            back={`/departements/${dept.id}`}
            note={
              siteLeader ? (
                <>Sur le site, le bouton WhatsApp de ce département écrit à <span className="font-semibold text-ccr-ink">{fullName(siteLeader)}</span>.</>
              ) : (
                <span className="font-semibold text-ccr-magenta">Aucun responsable avec un numéro valide : les messages WhatsApp vont au contact général du site. Donnez le rôle « Responsable » à quelqu&rsquo;un et complétez son numéro.</span>
              )
            }
          />
        ) : null}
        {isCom ? (
          <Card className="border-ccr-blue/20">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-lg font-bold">Diffuser sur WhatsApp</h2>
              <Link href="/annonces" className="text-xs font-semibold text-ccr-magenta hover:underline">Toutes les annonces</Link>
            </div>
            <p className="mt-1 text-sm text-ccr-ink/70">Un message par annonce : une image ou un MP3, avec le texte en légende, à publier tout de suite ou à programmer dans le canal d&rsquo;annonces de la communauté. Réservé à la Communication.</p>
            <div className="mt-4 rounded-2xl bg-ccr-sky/10 p-4">
              <p className="text-sm font-semibold">Lien Zoom du rassemblement</p>
              {manage ? (
                <form action={saveMeetingUrl} className="mt-2 space-y-2">
                  <input type="hidden" name="departmentId" value={dept.id} />
                  <Input aria-label="Lien de la réunion en ligne" name="meetingUrl" type="url" defaultValue={setting?.meetingUrl ?? ""} placeholder="https://us02web.zoom.us/j/…" className="mt-0 w-full" />
                  <p className="pt-1 text-sm font-semibold">Lien du groupe Annonces de la communauté</p>
                  <p className="text-xs text-ccr-ink/70">Dans WhatsApp : groupe Annonces, infos du groupe, « Inviter via un lien », copier. Le bouton « Ouvrir le groupe Annonces » y mènera directement.</p>
                  <Input aria-label="Lien du groupe WhatsApp" name="announceGroupUrl" type="url" defaultValue={setting?.announceGroupUrl ?? ""} placeholder="https://chat.whatsapp.com/…" className="mt-0 w-full" />
                  <Button type="submit" variant="secondary">Enregistrer</Button>
                </form>
              ) : (
                <p className="mt-1 break-all text-xs text-ccr-ink/70">{setting?.meetingUrl ?? "Pas encore enregistré."}</p>
              )}
              {setting?.meetingUrl ? (
                <form action={sendMeetingNow} className="mt-3 space-y-3">
                  <input type="hidden" name="departmentId" value={dept.id} />
                  <div className="max-w-sm">
                    <p className="mb-1 text-xs font-semibold text-ccr-ink/70">Affiche du rassemblement (facultatif) : elle part avec le message en légende</p>
                    <MediaField name="imageUrl" kind="image" defaultValue={null} supabaseUrl={supabaseEnv()?.url ?? null} supabaseKey={supabaseEnv()?.key ?? null} />
                  </div>
                  <button type="submit" className={`inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold ${WA_BUTTON}`}>
                    <WhatsAppGlyph /> Envoyer le lien du rassemblement maintenant
                  </button>
                </form>
              ) : (
                <p className="mt-2 text-xs text-ccr-ink/70">Enregistrez le lien une fois : il sera repris automatiquement dans les annonces du rassemblement en ligne.</p>
              )}
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {[
                { href: "/annonces?modele=zoom", t: "Lien du rassemblement en ligne", d: "Message avec le lien Zoom" },
                { href: "/annonces?modele=audio", t: "Audio de la prédication", d: "MP3 et message du dimanche" },
                { href: "/annonces?modele=photos", t: "Photos du rassemblement", d: "La photo et son texte" },
              ].map((x) => (
                <Link key={x.href} href={x.href} className="rounded-2xl border border-ccr-ink/10 bg-white p-3 transition-colors hover:border-ccr-blue/40 hover:bg-ccr-sky/5">
                  <span className="block text-sm font-semibold">{x.t}</span>
                  <span className="block text-xs text-ccr-ink/70">{x.d}</span>
                </Link>
              ))}
            </div>
          </Card>
        ) : null}
        {isEcodim ? (
          <Link href={`/departements/${dept.id}/ecodim`} className="block rounded-3xl border border-ccr-gold/30 bg-gradient-to-br from-ccr-sky/10 via-white to-ccr-gold/10 p-5 transition-colors hover:border-ccr-gold">
            <span className="block font-display text-lg font-bold">Programme des leçons et suivi des enfants</span>
            <span className="mt-1 block text-sm text-ccr-ink/70">Les leçons apprises et à venir sur une ligne du temps, et le niveau de chaque enfant aux activités d&rsquo;évaluation.</span>
          </Link>
        ) : null}
        {subgroups.length ? (
          <Card>
            <div id="groupes" className="flex flex-wrap items-baseline justify-between gap-2 scroll-mt-24">
              <h2 className="font-display text-lg font-bold">Groupes {subgroups.map((g) => g.name).join(" et ")}</h2>
              <p className="text-xs text-ccr-ink/70">Activités régulières de chaque groupe et jeunes à intégrer.</p>
            </div>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              {subgroups.map((g, gi) => {
                const ms = dept.memberships.filter((m) => m.subgroupId === g.id);
                const acts = allEvents.filter((e) => e.subgroupId === g.id);
                const tone = gi % 2 === 0 ? "from-ccr-gold-light/25 to-ccr-orange/10" : "from-ccr-sky/20 to-ccr-blue/10";
                return (
                  <div key={g.id} className={`rounded-2xl bg-gradient-to-br ${tone} p-4`}>
                    <p className="font-display text-xl font-black">{g.name}</p>
                    <p className="text-xs text-ccr-ink/70">Responsable : {g.leaderMemberId ? leaderNames.get(g.leaderMemberId) ?? "à désigner" : "à désigner"} · {ms.length} membre(s)</p>
                    <p className="mt-3 text-xs font-bold uppercase tracking-wide text-ccr-ink/70">Activités régulières</p>
                    {acts.length ? (
                      <ul className="mt-1 space-y-1 text-sm">
                        {acts.map((e) => (
                          <li key={e.id} className="flex items-start justify-between gap-2">
                            <span>
                              <span className="font-semibold">{DAYS.find((d) => d.key === e.dayOfWeek)?.label} {e.startTime}{e.endTime ? `-${e.endTime}` : ""}</span> · {e.title}
                              {e.description ? <span className="block text-xs text-ccr-ink/70">{e.description}</span> : null}
                            </span>
                            {manage ? (
                              <form action={deleteDepartmentEvent}>
                                <input type="hidden" name="id" value={e.id} />
                                <button type="submit" className="text-xs text-ccr-magenta hover:underline" title="Retirer">Retirer</button>
                              </form>
                            ) : null}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="mt-1 text-sm text-ccr-ink/70">Aucune activité enregistrée pour l&rsquo;instant.</p>
                    )}
                    {manage ? (
                      <details className="mt-3">
                        <summary className="cursor-pointer text-sm font-semibold text-ccr-magenta">+ Ajouter une activité de {g.name}</summary>
                        <form action={addDepartmentEvent} className="mt-2 space-y-2">
                          <input type="hidden" name="departmentId" value={dept.id} />
                          <input type="hidden" name="subgroupId" value={g.id} />
                          <Input aria-label="Titre de l'événement" name="title" placeholder="Ex. Étude biblique, sortie, répétition" required />
                          <div className="grid grid-cols-2 gap-2">
                            <Select aria-label="Type" name="type" defaultValue="OTHER" options={Object.entries(EVENT_TYPES)} />
                            <Select name="dayOfWeek" defaultValue="SATURDAY" options={DAYS.map((d) => [d.key, d.label])} />
                            <Input name="startTime" type="time" required />
                            <Input name="endTime" type="time" />
                          </div>
                          <Textarea aria-label="Précision : lieu, fréquence" name="description" rows={2} placeholder="Précision : lieu, fréquence (chaque semaine, 1er samedi du mois…)" />
                          <Button type="submit">Ajouter</Button>
                        </form>
                      </details>
                    ) : null}
                    {ms.length ? <p className="mt-3 text-xs text-ccr-ink/70">{ms.map((m) => fullName(m.member)).join(", ")}</p> : null}
                  </div>
                );
              })}
            </div>
            {(() => {
              const sans = equipe.filter((m) => !m.subgroupId);
              return sans.length ? (
                <div className="mt-5 rounded-2xl border border-ccr-magenta/20 bg-ccr-magenta/5 p-4">
                  <p className="font-semibold">À intégrer dans un groupe ({sans.length})</p>
                  <p className="text-xs text-ccr-ink/70">Les responsables de groupe les relancent et les accueillent, comme les nouveaux venus.</p>
                  <ul className="mt-3 divide-y divide-ccr-ink/5">
                    {sans.map((m) => (
                      <li key={m.id} className="flex flex-wrap items-center gap-2 py-2">
                        <span className="min-w-0 flex-1 text-sm font-semibold">{fullName(m.member)}</span>
                        {m.member.phone ? (
                          <a
                            href={waLink(m.member.phone, `Bonjour ${m.member.firstName}, la Jeunesse de CCR Casablanca se retrouve en deux groupes, ${subgroups.map((g) => g.name).join(" et ")}. On aimerait t'accueillir dans l'un d'eux : quand es-tu disponible pour en parler ?`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${WA_BUTTON}`}
                          >
                            <WhatsAppGlyph className="h-3.5 w-3.5" /> Relancer
                          </a>
                        ) : (
                          <span className="text-xs text-ccr-ink/65">pas de téléphone</span>
                        )}
                        {manage ? (
                          <form action={setMemberSubgroup} className="flex gap-1.5">
                            <input type="hidden" name="membershipId" value={m.id} />
                            <Select aria-label="Sous-groupe" name="subgroupId" defaultValue="" empty="Choisir un groupe" options={subgroups.map((g) => [g.id, g.name])} className="mt-0 py-1.5 text-sm" />
                            <Button type="submit" variant="secondary" className="px-3 py-1.5">OK</Button>
                          </form>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null;
            })()}
          </Card>
        ) : null}
        {hasLeads ? (
          <Card>
            <div id="leads" className="flex flex-wrap items-baseline justify-between gap-2 scroll-mt-24">
              <h2 className="font-display text-lg font-bold">Leads des prochains rassemblements</h2>
              <p className="text-xs text-ccr-ink/70">{manage ? "Choisissez qui dirige les chants." : "Désignés par le responsable."}</p>
            </div>
            {!leadsAvailable ? (
              <p className="mt-2 text-sm text-ccr-ink/70">Disponible une fois la base mise à jour (script des leads).</p>
            ) : (
              <>
                <ul className="mt-3 divide-y divide-ccr-ink/5">
                  {serviceDays.map((sd) => {
                    const lead = leads.get(sd.day);
                    return (
                      <li key={sd.day} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 py-3 sm:grid-cols-[11rem_minmax(0,1fr)_5.5rem]">
                        <span className="min-w-0">
                          <span className="block text-sm font-semibold first-letter:uppercase">{sd.date}</span>
                          <span className="block text-xs text-ccr-ink/70">{sd.rassemblement}, {sd.time.replace(":", "h")}</span>
                        </span>
                        {lead?.phone ? (
                          <a
                            href={waLink(lead.phone, leadMessage(lead.firstName, sd))}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="justify-self-end rounded-full bg-ccr-magenta/10 px-3 py-1.5 text-xs font-semibold text-ccr-magenta hover:bg-ccr-magenta/15 sm:order-last"
                          >
                            Prévenir
                          </a>
                        ) : (
                          <span className="sm:order-last" />
                        )}
                        {manage ? (
                          <form action={setServiceLead} className="col-span-2 flex min-w-0 gap-2 sm:col-span-1">
                            <input type="hidden" name="departmentId" value={dept.id} />
                            <input type="hidden" name="day" value={sd.day} />
                            <Select
                              name="memberId"
                              defaultValue={lead?.id ?? ""}
                              empty="À désigner"
                              aria-label={`Lead du ${sd.date}`}
                              options={equipe.map((ms) => [ms.memberId, `${fullName(ms.member)}${ms.role ? ` (${ms.role})` : ""}`])}
                              className="mt-0 min-w-0 flex-1 truncate"
                            />
                            <Button type="submit" variant="secondary" className="shrink-0 px-4">OK</Button>
                          </form>
                        ) : (
                          <span className={`col-span-2 text-sm sm:col-span-1 ${lead ? "font-semibold" : "text-ccr-ink/65"}`}>{lead ? fullName(lead) : "À désigner"}</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <div className="mt-4 flex flex-wrap gap-3 border-t border-ccr-ink/10 pt-4">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(planningMessage(dept.name, serviceDays.map((sd) => ({ s: sd, name: leads.get(sd.day) ? fullName(leads.get(sd.day)!) : null }))))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${WA_BUTTON}`}
                  >
                    <WhatsAppGlyph />
                    Partager le planning sur WhatsApp
                  </a>
                  {groupUrl ? (
                    <a href={groupUrl} target="_blank" rel="noopener noreferrer" className="rounded-full border border-ccr-ink/15 px-4 py-2 text-sm font-semibold hover:border-ccr-ink">
                      Ouvrir le groupe
                    </a>
                  ) : null}
                </div>
              </>
            )}
          </Card>
        ) : null}
        {user.role === "SUPER_ADMIN" && isProtocol(dept.name) ? (
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">Accès aux présences</h2>
              <p className="text-sm text-ccr-ink/70">Chaque membre de l&rsquo;équipe pointe avec son compte ; responsable et adjoint gèrent tout.</p>
            </div>
            <Link href="/utilisateurs#protocole" className="rounded-full bg-ccr-gold px-5 py-2.5 text-sm font-semibold text-ccr-ink hover:bg-ccr-gold-light">Ouvrir les accès</Link>
          </Card>
        ) : null}
        {manage ? (
          <Card className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold">Badges de l&rsquo;équipe</h2>
              <p className="text-sm text-ccr-ink/70">Photos, impression de tous les badges ou d&rsquo;un seul. Visible par vous seul(e) et la direction.</p>
            </div>
            <Link href={`/badges/departement/${dept.id}`} className="rounded-full bg-ccr-ink px-5 py-2.5 text-sm font-semibold text-ccr-cream hover:bg-ccr-ink/85">Voir les badges</Link>
          </Card>
        ) : null}
        <Card>
          <h2 className="font-display text-lg font-bold">Équipe et rôles</h2>
          <ul className="mt-4 divide-y divide-ccr-ink/5">
            {[...equipe].sort((a, b) => Number(!!b.role?.toLowerCase().startsWith("responsable")) - Number(!!a.role?.toLowerCase().startsWith("responsable"))).map((ms) => (
              <li key={ms.id} className="flex flex-wrap items-center gap-3 py-2">
                {seeMembers ? (
                  <Link href={`/membres/${ms.memberId}`} className="w-48 font-semibold hover:text-ccr-magenta">
                    {fullName(ms.member)}
                  </Link>
                ) : (
                  <span className="w-48 font-semibold">{fullName(ms.member)}</span>
                )}
                {manage ? (
                  <form action={updateMembershipRole} className="flex flex-1 gap-2">
                    <input type="hidden" name="id" value={ms.id} />
                    <Select aria-label="Rôle" name="role" defaultValue={ms.role ?? ""} empty="Rôle…" options={roleOptions(ms.role)} className="mt-0" />
                    <Button type="submit" variant="secondary">OK</Button>
                  </form>
                ) : <span className="flex-1 text-sm text-ccr-ink/70">{ms.role ?? ""}</span>}
                {manage ? (
                  <form action={removeDepartmentMember}>
                    <input type="hidden" name="id" value={ms.id} />
                    <button type="submit" className="text-xs font-semibold text-ccr-magenta hover:underline">
                      Retirer
                    </button>
                  </form>
                ) : null}
              </li>
            ))}
          </ul>
          {enfants.length ? (
            <div className="mt-6 border-t border-ccr-ink/10 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold">Enfants ({enfants.length})</h3>
                {kidsEditable ? <Link href={`/departements/${dept.id}/enfants`} className="text-sm font-semibold text-ccr-magenta hover:underline">Noms, parents et présences</Link> : null}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {enfants.map((ms) =>
                  seeMembers ? (
                    <Link key={ms.id} href={`/membres/${ms.memberId}`} className="rounded-full bg-ccr-cream px-3 py-1 text-xs font-semibold hover:bg-ccr-gold/20">
                      {fullName(ms.member)}
                    </Link>
                  ) : (
                    <span key={ms.id} className="rounded-full bg-ccr-cream px-3 py-1 text-xs font-semibold">{fullName(ms.member)}</span>
                  ),
                )}
              </div>
            </div>
          ) : null}
          <div className="mt-6 border-t border-ccr-ink/10 pt-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-base font-bold">États de besoin</h3>
              {canAskNeeds ? (
                <Link href={`/besoins/nouveau?departement=${dept.id}`} className="text-sm font-semibold text-ccr-magenta hover:underline">+ Faire un état de besoin</Link>
              ) : null}
            </div>
            {dept.needs.length ? (
              <ul className="mt-2 space-y-1 text-sm">
                {dept.needs.map((n) => (
                  <li key={n.id}>
                    <Link href={`/besoins/${n.id}`} className="hover:text-ccr-magenta">{n.title}</Link>
                    <span className="text-xs text-ccr-ink/70"> ({NEED_STATUS[n.status].label})</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-ccr-ink/70">Aucun pour l&rsquo;instant.</p>
            )}
          </div>
          {manage ? (
            <form action={addDepartmentMember} className="mt-6 grid gap-3 border-t border-ccr-ink/10 pt-4 sm:grid-cols-[1fr_1fr_auto]">
              <input type="hidden" name="departmentId" value={dept.id} />
              <Select aria-label="Membre" name="memberId" empty="Ajouter un membre…" options={members.map((m) => [m.id, fullName(m)])} className="mt-0" />
              <Select aria-label="Rôle" name="role" empty="Rôle…" options={roleOptions(null)} className="mt-0" />
              <Button type="submit">Ajouter</Button>
            </form>
          ) : null}
        </Card>
        </div>

        <div className="space-y-6">
          {leadsAvailable && (manage || groupUrl) ? (
            <Card>
              <h2 className="font-display text-lg font-bold">Groupe WhatsApp</h2>
              {manage ? (
                <form action={saveGroupUrl} className="mt-3 space-y-2">
                  <input type="hidden" name="departmentId" value={dept.id} />
                  <Input aria-label="Lien du groupe WhatsApp" name="whatsappGroupUrl" type="url" defaultValue={groupUrl ?? ""} placeholder="https://chat.whatsapp.com/…" className="mt-0" />
                  <Button type="submit" variant="secondary">Enregistrer le lien</Button>
                </form>
              ) : (
                <a href={groupUrl!} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-ccr-magenta hover:underline">Rejoindre le groupe</a>
              )}
            </Card>
          ) : null}
          <Card>
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-lg font-bold">Programme</h2>
              {events.length ? (
                <a href={`/departements/${dept.id}/agenda`} className="text-xs font-semibold text-ccr-magenta hover:underline">
                  Ajouter à mon agenda
                </a>
              ) : null}
            </div>
            {!available ? (
              <p className="mt-2 text-sm text-ccr-ink/70">Le programme sera disponible une fois la base mise à jour.</p>
            ) : events.length ? (
              <ul className="mt-3 divide-y divide-ccr-ink/5">
                {events.map((e) => (
                  <li key={e.id} className="py-3">
                    <p className="font-semibold">{e.title}</p>
                    <p className="text-sm text-ccr-ink/70 first-letter:uppercase">{eventWhen(e)}</p>
                    {e.description ? <p className="mt-1 text-xs text-ccr-ink/70">{e.description}</p> : null}
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                      <a
                        href={`https://wa.me/?text=${encodeURIComponent(announcement(dept.name, e))}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${WA_BUTTON}`}
                      >
                        <WhatsAppGlyph className="h-3.5 w-3.5" />
                        Prévenir l&rsquo;équipe
                      </a>
                      {manage ? (
                        <form action={deleteDepartmentEvent}>
                          <input type="hidden" name="id" value={e.id} />
                          <button type="submit" className="text-xs font-semibold text-ccr-ink/70 hover:text-ccr-magenta">Retirer</button>
                        </form>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-ccr-ink/70">Aucun rendez-vous régulier pour l&rsquo;instant.</p>
            )}
            {manage && available ? (
              <details className="mt-4 border-t border-ccr-ink/10 pt-3">
                <summary className="cursor-pointer text-sm font-semibold text-ccr-magenta">+ Ajouter un rendez-vous</summary>
                <form action={addDepartmentEvent} className="mt-3 space-y-3">
                  <input type="hidden" name="departmentId" value={dept.id} />
                  <Field label="Intitulé"><Input name="title" placeholder="Ex. Répétition" required /></Field>
                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Type"><Select name="type" defaultValue="REHEARSAL" options={Object.entries(EVENT_TYPES)} /></Field>
                    <Field label="Jour"><Select name="dayOfWeek" defaultValue="SATURDAY" options={DAYS.map((d) => [d.key, d.label])} /></Field>
                    <Field label="Début"><Input name="startTime" type="time" required /></Field>
                    <Field label="Fin"><Input name="endTime" type="time" /></Field>
                  </div>
                  <Field label="Précision (facultatif)"><Textarea name="description" rows={2} placeholder="Ex. En ligne, lien envoyé sur le groupe." /></Field>
                  <Button type="submit">Ajouter</Button>
                </form>
              </details>
            ) : null}
          </Card>
        {editable ? (
          <>
            <Card>
              <form action={saveDepartment} className="space-y-4">
                <input type="hidden" name="id" value={dept.id} />
                <Field label="Nom">
                  <Input name="name" defaultValue={dept.name} required />
                </Field>
                <Field label="Description">
                  <Textarea name="description" rows={4} defaultValue={dept.description ?? ""} />
                </Field>
                <Button type="submit">Enregistrer</Button>
              </form>
            </Card>
            <form action={deleteDepartment} className="space-y-2">
              <input type="hidden" name="id" value={dept.id} />
              <label className="flex items-center gap-2 text-xs text-ccr-ink/70">
                <input type="checkbox" name="confirm" required />
                Je confirme la suppression (les membres ne sont pas supprimés)
              </label>
              <Button type="submit" variant="danger">Supprimer le département</Button>
            </form>
          </>
        ) : null}
        </div>
      </div>
    </>
  );
}
