CREATE TABLE `links` (
	`code` text PRIMARY KEY NOT NULL,
	`secret` text NOT NULL,
	`guest` text,
	`verify` text,
	`offer` text NOT NULL,
	`answer` text,
	`expires` integer NOT NULL
);
