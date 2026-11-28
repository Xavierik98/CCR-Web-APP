import Image from "next/image";
import type { ReactNode } from "react";

export default function SecuriteLayout({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ccr-ink px-5 py-12">
      <div className="w-full max-w-md rounded-2xl bg-ccr-cream p-7 shadow-2xl sm:p-8">
        <div className="mb-5 flex items-center gap-3">
          <Image src="/logo-ccr-famille.png" alt="" width={32} height={56} className="h-11 w-auto" />
          <div>
            <p className="font-display text-xl font-bold">Double authentification</p>
            <p className="text-xs text-ccr-ink/60">Espace gestion CCR Famille</p>
          </div>
        </div>
        {children}
      </div>
    </main>
  );
}
