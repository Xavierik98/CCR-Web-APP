import Link from "next/link";
import { AuthCard, AuthNotice } from "@/components/auth-card";
import { InstallButton } from "@/components/install";
import { LoginForm } from "@/components/login-form";
import { supabaseEnv } from "@/lib/supabase";
import { loginPassword } from "./actions";

// Connexion en deux étapes : e-mail et mot de passe, puis code à usage
// unique reçu par e-mail. Seules les adresses enregistrées par le super
// administrateur ont accès.
const MESSAGES: Record<string, string> = {
  acces: "Votre adresse n'a pas accès à l'intranet. Demandez au super administrateur de l'ajouter.",
  identifiants: "E-mail ou mot de passe incorrect. Première connexion ? Créez votre mot de passe avec le lien ci-dessous.",
  premiere: "Votre accès est bien ouvert, mais votre mot de passe n'est pas encore créé. Cliquez sur « Mot de passe oublié » ci-dessous : vous recevrez un lien pour le choisir.",
  champs: "Indiquez votre e-mail et votre mot de passe.",
  delai: "Le délai pour saisir le code est dépassé. Reconnectez-vous.",
  envoi: "Le code n'a pas pu être envoyé. Réessayez dans un instant.",
  trop: "Trop de tentatives en peu de temps. Patientez un quart d'heure avant de réessayer.",
  session: "Votre session n'a pas été ouverte avec la procédure complète. Reconnectez-vous.",
  lien: "Ce lien a expiré ou a déjà servi. Reconnectez-vous.",
  navigateur: "Ouvrez le lien de connexion dans le navigateur où vous avez saisi votre mot de passe, juste après l'avoir saisi.",
};

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ erreur?: string; change?: string }> }) {
  const { erreur, change } = await searchParams;
  const configured = supabaseEnv() !== null;
  return (
    <AuthCard title="Bon retour parmi nous" subtitle={process.env.LOGIN_EMAIL_STEP === "off" ? "Connexion avec votre adresse e-mail et votre mot de passe." : "Connexion avec votre mot de passe, puis un code reçu par e-mail."}>
      {!configured ? (
        <AuthNotice tone="magenta">La base de données n&rsquo;est pas encore reliée à ce site.</AuthNotice>
      ) : (
        <>
          {change ? <AuthNotice>Mot de passe enregistré. Vous pouvez vous connecter.</AuthNotice> : null}
          {erreur && MESSAGES[erreur] ? <AuthNotice tone="magenta">{MESSAGES[erreur]}</AuthNotice> : null}
          <LoginForm action={loginPassword} />
          <p className="mt-5 text-center text-sm">
            <Link href="/login/mot-de-passe-oublie" className="font-semibold text-ccr-gold-light hover:underline">
              Mot de passe oublié ou première connexion
            </Link>
          </p>
          <div className="mt-4 flex justify-center border-t border-white/10 pt-4">
            <InstallButton className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-ccr-cream/80 ring-1 ring-white/20 transition-colors hover:bg-white/10 hover:text-ccr-cream" />
          </div>
        </>
      )}
    </AuthCard>
  );
}
