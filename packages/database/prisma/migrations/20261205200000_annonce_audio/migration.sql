ALTER TABLE "Announcement" ADD COLUMN IF NOT EXISTS "audioUrl" TEXT;
SELECT count(*) AS colonne FROM information_schema.columns WHERE table_name = 'Announcement' AND column_name = 'audioUrl';
