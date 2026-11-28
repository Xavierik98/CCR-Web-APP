import { Metadata } from "next";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: "QR Mise à jour - CCR Famille",
};

export default async function QRPage() {
  const user = await requireUser();

  // Vérifier que c'est un admin
  if (user.role !== "SUPER_ADMIN" && user.role !== "ADMIN") {
    return (
      <div className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-200">
        Vous n'avez pas accès à cette page.
      </div>
    );
  }

  const updateUrl = `${process.env.NEXT_PUBLIC_SITE_URL || "https://ccr-famille-public.vercel.app"}/mise-a-jour`;
  // Générer le QR code via API externe (qrserver.com)
  const qrDataUrl = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(updateUrl)}`;

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-ccr-cream">QR Code Mise à jour</h1>
        <p className="mt-2 text-ccr-cream/70">Scannez ou imprimez ce QR code pour diriger les membres vers le formulaire de mise à jour</p>
      </div>

      {/* QR Code Display */}
      <div className="rounded-2xl border border-ccr-cream/20 bg-ccr-cream/5 p-8 backdrop-blur">
        <div className="flex justify-center mb-6">
          <div className="bg-white p-4 rounded-lg">
            <img src={qrDataUrl} alt="QR Code" width={300} height={300} />
          </div>
        </div>

        <p className="text-center text-sm text-ccr-cream/70 mb-6">
          URL: <span className="font-mono text-xs text-ccr-gold">{updateUrl}</span>
        </p>

        {/* Instructions */}
        <div className="space-y-4 text-sm text-ccr-cream/80">
          <div>
            <p className="font-semibold text-ccr-cream mb-2">Instructions d'utilisation :</p>
            <ul className="list-disc list-inside space-y-1 ml-2">
              <li>Imprimez ce QR code et collez-le à l'entrée de l'église</li>
              <li>Les membres peuvent scanner pour mettre à jour leurs infos</li>
              <li>Le formulaire récupère aussi les numéros WhatsApp des groupes</li>
              <li>Les données sont sauvegardées directement en base de données</li>
            </ul>
          </div>
        </div>

        {/* Download Button */}
        <div className="mt-6 flex gap-3">
          <a
            href={qrDataUrl}
            download="ccr-famille-qr-mise-a-jour.png"
            className="flex-1 rounded-lg bg-ccr-gold py-3 px-4 text-center font-semibold text-ccr-ink hover:bg-ccr-gold/90 transition-colors"
          >
            Télécharger PNG
          </a>
          <button
            onClick={() => window.print()}
            className="flex-1 rounded-lg bg-ccr-blue/20 border border-ccr-blue/30 py-3 px-4 text-center font-semibold text-ccr-cream hover:bg-ccr-blue/30 transition-colors"
          >
            Imprimer
          </button>
        </div>
      </div>
    </div>
  );
}
