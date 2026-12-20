-- Corrects three spellings the owner confirmed. Each line only touches the exact old text.
UPDATE `projects` SET `title` = 'Uhud Mayer Badhon' WHERE `title` = 'Uhud Mayer Badon';--> statement-breakpoint
UPDATE `projects` SET `title` = 'Uhud Sarkar Garden' WHERE `title` = 'Uhud Sarkar Garder';--> statement-breakpoint
UPDATE `projects` SET `location` = 'Dhanmondi' WHERE `location` = 'Danmondi';
