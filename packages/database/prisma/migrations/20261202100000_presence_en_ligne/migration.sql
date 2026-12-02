-- Présence en ligne : une personne pointée peut avoir suivi le culte à distance.
ALTER TYPE "CheckInMethod" ADD VALUE IF NOT EXISTS 'ONLINE';
