-- Photo envoyée avec « Ma fiche » : reprise sur la fiche du membre (et son
-- badge) à la validation.
ALTER TABLE "MemberSubmission" ADD COLUMN "photoUrl" TEXT;
