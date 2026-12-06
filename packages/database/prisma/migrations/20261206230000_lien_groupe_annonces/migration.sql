-- Lien d'invitation du groupe Annonces de la communauté WhatsApp : le bouton
-- « Ouvrir le groupe Annonces » des annonces y mène directement.
ALTER TABLE "DepartmentSetting" ADD COLUMN "announceGroupUrl" TEXT;
