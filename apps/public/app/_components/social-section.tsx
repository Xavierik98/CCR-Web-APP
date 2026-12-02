"use client";
import Link from "next/link";
import { Button } from "@/components/ui";

export default function SocialSection() {
  return (
    <section className="py-12 px-4 bg-gradient-to-br from-ccr-magenta/10 to-ccr-gold/10">
      <div className="max-w-2xl mx-auto">
        <h2 className="text-3xl font-bold text-center mb-8">Soutenir l'œuvre</h2>
        
        <div className="grid gap-4">
          <Link href="/faire-un-don" className="block">
            <Button className="w-full bg-ccr-gold hover:bg-ccr-gold-light text-ccr-ink">
              💝 Faire un don
            </Button>
          </Link>
          
          <Link href="/engagements" className="block">
            <Button className="w-full border-2 border-ccr-magenta hover:bg-ccr-magenta/5">
              📅 Engagement mensuel
            </Button>
          </Link>
          
          <Link href="/demandes" className="block">
            <Button className="w-full border-2 border-ccr-blue hover:bg-ccr-blue/5">
              🤝 Demandes de soutien
            </Button>
          </Link>
        </div>

        <div className="mt-8 p-4 bg-white/50 rounded-2xl text-center text-sm text-ccr-ink/70">
          <p>RIB disponible sur demande: <a href="https://wa.me/+212600000000" className="text-ccr-magenta font-semibold">WhatsApp</a></p>
        </div>
      </div>
    </section>
  );
}
