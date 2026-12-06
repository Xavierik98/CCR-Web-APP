"use server";

import { prisma } from "@ccr/database";
import { memberFromPhotoKey } from "@/lib/photo-link";
import { uploadPhoto } from "@/lib/photo-upload";

// Le membre ajoute lui-même sa photo grâce à son lien personnel.
export async function saveMyPhoto(key: string, dataUrl: string | null): Promise<{ ok: boolean }> {
  const memberId = memberFromPhotoKey(key);
  if (!memberId || !dataUrl) return { ok: false };
  const photoUrl = await uploadPhoto(dataUrl);
  if (!photoUrl) return { ok: false };
  await prisma.member.update({ where: { id: memberId }, data: { photoUrl } });
  return { ok: true };
}
