"use client";

import { CheckedField } from "@ccr/ui/src/checked-field";
import { useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icon } from "../../_components/icon";
import { FormSuccess, SiteForm } from "../../_components/site-form";
import type { Departement } from "../../_data/departements";
import { DepartmentIcon } from "./department-icon";
import { COULEURS, joinLink } from "./theme";

const champ =
  "mt-1 w-full rounded-xl border border-ccr-ink/15 bg-ccr-cream/60 px-3 py-2.5 text-base outline-none transition focus:border-ccr-gold focus:bg-white focus:ring-2 focus:ring-ccr-gold/30 sm:text-sm";

// « Rejoindre » : écrire tout de suite au responsable sur WhatsApp, ou laisser
// ses coordonnées ; la demande s'affiche alors dans son espace de l'intranet.
export function JoinButton({ d, className, children, tabIndex, label }: { d: Pick<Departement, "nom" | "couleur" | "icone">; className: string; children: ReactNode; tabIndex?: number; label?: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const c = COULEURS[d.couleur];
  const show = () => {
    setOpen(true);
    requestAnimationFrame(() => dialog.current?.showModal());
  };
  return (
    <>
      <button
        type="button"
        tabIndex={tabIndex}
        aria-label={label}
        aria-haspopup="dialog"
        className={className}
        onClick={(e) => {
          e.stopPropagation();
          show();
        }}
      >
        {children}
      </button>
      {open
        ? createPortal(
            <dialog
              ref={dialog}
              aria-label={`Rejoindre le département ${d.nom}`}
              onClose={() => setOpen(false)}
              onClick={(e) => {
                if (e.target === e.currentTarget) dialog.current?.close();
              }}
              onPointerDown={(e) => e.stopPropagation()}
              onPointerUp={(e) => e.stopPropagation()}
              className="join-dialog m-auto max-h-[92dvh] w-[calc(100vw-2rem)] max-w-md overflow-y-auto rounded-[2rem] bg-white p-0 text-left text-ccr-ink shadow-2xl backdrop:bg-ccr-ink/60 backdrop:backdrop-blur-sm"
            >
              <span aria-hidden="true" className={`block h-2 ${c.bar}`} />
              <div className="p-6 sm:p-7">
                <div className="flex items-start gap-4">
                  <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${c.pastille}`}>
                    <DepartmentIcon name={d.icone} className={`h-8 w-8 ${c.icon}`} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ccr-ink/65">Rejoindre</p>
                    <h2 className="font-display text-2xl font-black leading-tight">{d.nom}</h2>
                  </div>
                  <button type="button" onClick={() => dialog.current?.close()} aria-label="Fermer" className="-mr-2 -mt-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-ccr-ink/65 hover:bg-ccr-ink/5 hover:text-ccr-ink">
                    &times;
                  </button>
                </div>

                <a href={joinLink(d.nom)} target="_blank" rel="noopener noreferrer" className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-ccr-sky to-ccr-blue px-5 py-3.5 text-sm font-bold text-white transition-[filter] hover:brightness-110">
                  <Icon name="whatsapp" className="h-5 w-5" /> Écrire au responsable sur WhatsApp
                </a>

                <p className="my-5 flex items-center gap-3 text-xs font-semibold text-ccr-ink/65 before:h-px before:flex-1 before:bg-ccr-ink/10 after:h-px after:flex-1 after:bg-ccr-ink/10">ou soyez recontacté</p>

                <SiteForm
                  endpoint="/api/message"
                  submitLabel="Envoyer ma demande"
                  className="grid gap-3 sm:grid-cols-2"
                  build={(fd) => ({ kind: "REJOINDRE", department: d.nom, firstName: fd.get("prenom"), lastName: fd.get("nom"), phone: fd.get("telephone"), message: fd.get("message"), site_web: fd.get("site_web") })}
                  success={<FormSuccess title="Demande envoyée" text={`Elle est bien arrivée. Le responsable du département ${d.nom} vous recontactera.`} />}
                >
                  <CheckedField kind="name" label="Prénom" name="prenom" autoComplete="given-name" inputClassName={champ} compact />
                  <CheckedField kind="name" label="Nom" name="nom" autoComplete="family-name" inputClassName={champ} compact />
                  <div className="col-span-full">
                    <CheckedField kind="phone" label="Téléphone" name="telephone" autoComplete="tel" inputClassName={champ} compact />
                  </div>
                  <label className="col-span-full block">
                    <span className="text-xs font-semibold sm:text-sm">Un mot sur vous (facultatif)</span>
                    <textarea name="message" rows={2} maxLength={600} placeholder="Ce que vous aimez faire, vos disponibilités" className={champ} />
                  </label>
                </SiteForm>
              </div>
            </dialog>,
            document.body,
          )
        : null}
    </>
  );
}
