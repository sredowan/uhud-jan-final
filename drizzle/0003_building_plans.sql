ALTER TABLE `projects` ADD `buildingPlans` json;--> statement-breakpoint
-- Mayer Badhon's plans, taken from its brochure. Each line only fills a plan that is still empty.
UPDATE `project_units` SET `floorPlanImage` = '/images/plans/mayer-badhon/unit-a.webp' WHERE `projectId` = 'lqCkzVoEH0xrHScA5ARS' AND `name` = 'Unit A' AND (`floorPlanImage` IS NULL OR `floorPlanImage` = '');--> statement-breakpoint
UPDATE `project_units` SET `floorPlanImage` = '/images/plans/mayer-badhon/unit-b.webp' WHERE `projectId` = 'lqCkzVoEH0xrHScA5ARS' AND `name` = 'Unit B' AND (`floorPlanImage` IS NULL OR `floorPlanImage` = '');--> statement-breakpoint
UPDATE `project_units` SET `floorPlanImage` = '/images/plans/mayer-badhon/unit-c.webp' WHERE `projectId` = 'lqCkzVoEH0xrHScA5ARS' AND `name` = 'Unit C' AND (`floorPlanImage` IS NULL OR `floorPlanImage` = '');--> statement-breakpoint
UPDATE `projects` SET `buildingPlans` = '[{"title":"Typical floor, with Units A, B and C","image":"/images/plans/mayer-badhon/typical-floor.webp"},{"title":"Ground floor and car parking","image":"/images/plans/mayer-badhon/ground-floor.webp"}]' WHERE `id` = 'lqCkzVoEH0xrHScA5ARS' AND `buildingPlans` IS NULL;
