import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard, AuthNotice, authButton } from "@/components/auth-card";
import { OtpField } from "@/components/otp-field";
import { SubmitButton } from "@/components/submit-button";
import { STEP_COOKIE, readStep } from "@/lib/login-step";
import { resendCode, verifyCode } from "../actions";

export const dynamic = "force-dynamic";

const masque = (email: string) => email.replace(/^(.{2}).*(@.*)$/, "$1…$2");

export default async function CodePage({ searchParams }: { searchParams: Promise<{ erreur?: string; renvoye?: string }> }) {
  const email = readStep((await cookies()).get(STEP_COOKIE)?.value);
  if (!email) redirect("/login?erreur=delai");
  const sp = await searchParams;
  return (
    <AuthCard title="Vérification en deux étapes" subtitle={`Un e-mail vient d'être envoyé à ${masque(email)}.`}>
      <AuthNotice>Ouvrez cet e-mail dans ce même navigateur et cliquez sur le lien de connexion. S&rsquo;il contient un code, saisissez-le ci-dessous.</AuthNotice>
      {sp.erreur === "code" ? <AuthNotice tone="magenta">Code incorrect ou expiré. Vérifiez le dernier e-mail reçu.</AuthNotice> : null}
      {sp.erreur === "trop" ? <AuthNotice tone="magenta">Trop d&rsquo;e-mails envoyés en peu de temps. Patientez quelques minutes.</AuthNotice> : null}
      {sp.erreur === "envoi" ? <AuthNotice tone="magenta">Le code n&rsquo;a pas pu être renvoyé. Réessayez dans un instant.</AuthNotice> : null}
      {sp.renvoye ? <AuthNotice>Nouveau code envoyé.</AuthNotice> : null}
      <form action={verifyCode} className="flex flex-col gap-4">
        <OtpField />
        <SubmitButton className={authButton} pendingLabel="Vérification…">Valider le code</SubmitButton>
      </form>
      <form action={resendCode} className="mt-4 text-center">
        <button type="submit" className="text-sm font-semibold text-ccr-cream/70 hover:text-ccr-cream hover:underline">Renvoyer un code</button>
      </form>
      <p className="mt-2 text-center text-xs text-ccr-cream/50">
        Lien et code valables 10 minutes. <Link href="/login" className="underline">Recommencer</Link>
      </p>
    </AuthCard>
  );
}
