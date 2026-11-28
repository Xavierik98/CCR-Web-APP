-- Insertion des événements récurrents des départements
-- Louange : répétitions, prière Glad
-- Ordre : nettoyage
-- Prières : lundi-vendredi à minuit

-- Louange : Répétition samedi 14h30-18h30
INSERT INTO "DepartmentEvent" ("id", "departmentId", "title", "description", "type", "dayOfWeek", "startTime", "endTime", "notifyLeads", "notifyAllMembers", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, d.id, 'Répétition Louange', 'Répétition des chantres de Louange', 'REHEARSAL', 'SATURDAY', '14:30', '18:30', true, false, true, NOW(), NOW()
FROM "Department" d WHERE d.name = 'Louange'
ON CONFLICT DO NOTHING;

-- Louange : Prière Glad jeudi 19h
INSERT INTO "DepartmentEvent" ("id", "departmentId", "title", "description", "type", "dayOfWeek", "startTime", "endTime", "notifyLeads", "notifyAllMembers", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, d.id, 'Prière Glad (Louange)', 'Prière en ligne avec les chantres', 'PRAYER', 'THURSDAY', '19:00', NULL, true, true, true, NOW(), NOW()
FROM "Department" d WHERE d.name = 'Louange'
ON CONFLICT DO NOTHING;

-- Service d'ordre : Nettoyage samedi 09h00-11h00
INSERT INTO "DepartmentEvent" ("id", "departmentId", "title", "description", "type", "dayOfWeek", "startTime", "endTime", "notifyLeads", "notifyAllMembers", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, d.id, 'Nettoyage (Service d''ordre)', 'Nettoyage des locaux et matériel', 'CLEANING', 'SATURDAY', '09:00', '11:00', true, true, true, NOW(), NOW()
FROM "Department" d WHERE d.name = 'Service d''ordre'
ON CONFLICT DO NOTHING;

-- Prières : Lundi à minuit (00:00)
INSERT INTO "DepartmentEvent" ("id", "departmentId", "title", "description", "type", "dayOfWeek", "startTime", "endTime", "notifyLeads", "notifyAllMembers", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, d.id, 'Prière de minuit - Lundi', 'Rappel de prière à minuit', 'PRAYER', 'MONDAY', '00:00', NULL, true, false, true, NOW(), NOW()
FROM "Department" d WHERE d.name = 'Communication & Digital'
ON CONFLICT DO NOTHING;

-- Prières : Mardi à minuit
INSERT INTO "DepartmentEvent" ("id", "departmentId", "title", "description", "type", "dayOfWeek", "startTime", "endTime", "notifyLeads", "notifyAllMembers", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, d.id, 'Prière de minuit - Mardi', 'Rappel de prière à minuit', 'PRAYER', 'TUESDAY', '00:00', NULL, true, false, true, NOW(), NOW()
FROM "Department" d WHERE d.name = 'Communication & Digital'
ON CONFLICT DO NOTHING;

-- Prières : Mercredi à minuit
INSERT INTO "DepartmentEvent" ("id", "departmentId", "title", "description", "type", "dayOfWeek", "startTime", "endTime", "notifyLeads", "notifyAllMembers", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, d.id, 'Prière de minuit - Mercredi', 'Rappel de prière à minuit', 'PRAYER', 'WEDNESDAY', '00:00', NULL, true, false, true, NOW(), NOW()
FROM "Department" d WHERE d.name = 'Communication & Digital'
ON CONFLICT DO NOTHING;

-- Prières : Jeudi à minuit
INSERT INTO "DepartmentEvent" ("id", "departmentId", "title", "description", "type", "dayOfWeek", "startTime", "endTime", "notifyLeads", "notifyAllMembers", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, d.id, 'Prière de minuit - Jeudi', 'Rappel de prière à minuit', 'PRAYER', 'THURSDAY', '00:00', NULL, true, false, true, NOW(), NOW()
FROM "Department" d WHERE d.name = 'Communication & Digital'
ON CONFLICT DO NOTHING;

-- Prières : Vendredi à minuit
INSERT INTO "DepartmentEvent" ("id", "departmentId", "title", "description", "type", "dayOfWeek", "startTime", "endTime", "notifyLeads", "notifyAllMembers", "isActive", "createdAt", "updatedAt")
SELECT gen_random_uuid()::text, d.id, 'Prière de minuit - Vendredi', 'Rappel de prière à minuit', 'PRAYER', 'FRIDAY', '00:00', NULL, true, false, true, NOW(), NOW()
FROM "Department" d WHERE d.name = 'Communication & Digital'
ON CONFLICT DO NOTHING;
