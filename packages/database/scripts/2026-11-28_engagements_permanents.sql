-- Engagements possibles à tout moment : deux campagnes permanentes (sans date
-- de fin, formulaire toujours ouvert), modifiables dans la trésorerie.
insert into "Campaign" (id, name, "startDate", "endDate", description, monthly, "formOpen", "updatedAt", "updatedBy")
select 'permanent-soutien-mensuel', 'Soutien mensuel de l''église', '2026-11-01', null,
  'Un engagement chaque mois pour la vie de l''église : loyer, fonctionnement, œuvres. Vous choisissez le montant, la trésorerie vous envoie un petit rappel mensuel.',
  true, true, now(), 'création des engagements permanents'
where not exists (select 1 from "Campaign" where id = 'permanent-soutien-mensuel');

insert into "Campaign" (id, name, "startDate", "endDate", description, monthly, "formOpen", "updatedAt", "updatedBy")
select 'permanent-don-ponctuel', 'Don ponctuel à l''église', '2026-11-01', null,
  'Un engagement unique, au moment qui vous convient, pour soutenir l''œuvre de l''église.',
  false, true, now(), 'création des engagements permanents'
where not exists (select 1 from "Campaign" where id = 'permanent-don-ponctuel');
