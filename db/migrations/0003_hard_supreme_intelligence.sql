CREATE TABLE `exercise_body_parts` (
	`exercise_id` text NOT NULL,
	`body_part` text NOT NULL,
	PRIMARY KEY(`exercise_id`, `body_part`),
	FOREIGN KEY (`exercise_id`) REFERENCES `exercises`(`id`) ON UPDATE no action ON DELETE cascade
);
