"use client";
import { useState } from "react";
import { Button } from "@/components/ui";

export default function OnlineSelector({ members, eventId }: any) {
  const [selected, setSelected] = useState("");
  const mark = async () => {
    if (!selected) return;
    await fetch("/api/presences/mark-online", {
      method: "POST",
      body: JSON.stringify({ memberId: selected, eventId }),
      headers: { "Content-Type": "application/json" },
    });
    setSelected("");
  };
  return (
    <div className="bg-ccr-gold/10 p-4 rounded-2xl border border-ccr-gold/20">
      <h3 className="font-bold text-sm mb-3">Présent en ligne?</h3>
      <select value={selected} onChange={(e) => setSelected(e.target.value)} className="w-full p-2 border rounded-lg mb-2">
        <option value="">Sélectionner...</option>
        {members.map((m: any) => <option key={m.id} value={m.id}>{m.firstName} {m.lastName}</option>)}
      </select>
      <Button onClick={mark} className="w-full text-sm">En ligne</Button>
    </div>
  );
}
