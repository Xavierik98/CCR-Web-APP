import Link from "next/link";
import { AuthCard, AuthNotice, authButton, authInput } from "@/components/auth-card";
import { SubmitButton } from "@/components/submit-button";
import { forgotPassword } from "../actions";

export default async function OubliePage({ searchParams }: { searchParams: Promise<{ envoye?: string; erreur?: string }> }) {
  const sp = await searchParams;
  return (
    <AuthCard title="Mot de passe" subtitle="Oublié, ou première connexion : recevez un lien pour choisir votre mot de passe.">
      {sp.envoye ? (
        <AuthNotice>Si cette adresse a accès à l&rsquo;intranet, un lien vient de lui être envoyé. Ouvrez-le dans ce même navigateur.</AuthNotice>
      ) : (
        <>
          {sp.erreur === "trop" ? <AuthNotice tone="magenta">L&rsquo;envoi d&rsquo;e-mails est momentanément limité. Patientez une heure, ou demandez au super administrateur de vous envoyer directement un lien par WhatsApp (sans e-mail).</AuthNotice> : null}
          {sp.erreur === "lien" ? <AuthNotice tone="magenta">Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.</AuthNotice> : null}
          {sp.erreur === "email" ? <AuthNotice tone="magenta">Indiquez votre adresse e-mail.</AuthNotice> : null}
          <form action={forgotPassword} className="flex flex-col gap-4">
            <label className="block">
              <span className="text-sm font-semibold text-ccr-cream/85">Adresse e-mail</span>
              <input name="email" type="email" required autoComplete="email" className={authInput} />
            </label>
            <SubmitButton className={authButton} pendingLabel="Envoi…">Recevoir le lien</SubmitButton>
          </form>
        </>
      )}
      <p className="mt-5 text-center text-sm">
        <Link href="/login" className="font-semibold text-ccr-gold-light hover:underline">Retour à la connexion</Link>
      </p>
    </AuthCard>
  );
}
