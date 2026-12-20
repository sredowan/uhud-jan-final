CREATE TABLE `gallery_categories` (
	`id` varchar(36) NOT NULL,
	`name` varchar(100) NOT NULL,
	`createdAt` timestamp DEFAULT (now()),
	CONSTRAINT `gallery_categories_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `gallery_items` ADD `projectId` varchar(36);--> statement-breakpoint
ALTER TABLE `gallery_items` ADD `categoryId` varchar(36);--> statement-breakpoint
ALTER TABLE `gallery_items` ADD `takenAt` date;--> statement-breakpoint
INSERT INTO `gallery_categories` (`id`, `name`) VALUES ('office', 'Office');
