-- Églises de maison : Gironde (Jude NDJINGA), Maârif (Pasteur Arsène KIFILA,
-- assistant pasteur), Bourgogne (responsable à vérifier).
insert into "HouseChurch" (id, neighborhood, "leaderId", "toVerify", "updatedAt") values
  (gen_random_uuid()::text, 'Gironde', 'fc50a1da-c3b5-4523-8495-6cb9b25d364e', false, now()),
  (gen_random_uuid()::text, 'Maârif', '21970f63-4e10-49ce-b491-505a1e07182e', false, now()),
  (gen_random_uuid()::text, 'Bourgogne', null, true, now())
on conflict (neighborhood) do update set "leaderId" = excluded."leaderId", "toVerify" = excluded."toVerify";

update "Member" set functions = array_append(functions, 'Responsable d''église de maison')
where id in ('fc50a1da-c3b5-4523-8495-6cb9b25d364e', '21970f63-4e10-49ce-b491-505a1e07182e')
  and not ('Responsable d''église de maison' = any(functions));

-- Rappel au super administrateur : e-mail et téléphone requis pour chaque responsable.
insert into "Task" (id, title, description, "dueAt", "assigneeId", "createdAt")
select gen_random_uuid()::text,
  'Compléter l''e-mail et le téléphone des responsables',
  'E-mail manquant : Marie France, Apôtre Gael, Pasteur Arsène KIFILA, Eliel Michel KOUASSI, Ancien Blaise MOBOU, Bienvenu MOFFO, Pasteur Franz NDOKAYO, Apôtre Grèc REYES, Pasteur Gilblas TCHOUNAND. Téléphone manquant : Apôtre Gael, Pasteur Franz NDOKAYO, Apôtre Grèc REYES. À saisir dans Accès et rôles, section Responsables. Vérifier aussi le responsable de l''église de maison de Bourgogne.',
  '2026-12-05 09:00:00', u.id, now()
from "User" u where u.role = 'SUPER_ADMIN'
  and not exists (select 1 from "Task" t where t."assigneeId" = u.id and t.title = 'Compléter l''e-mail et le téléphone des responsables');
