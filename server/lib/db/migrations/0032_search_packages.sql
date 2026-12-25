UPDATE "SearchSettings" SET "enabled" = false, "primaryChannelId" = NULL, "revision" = "revision" + 1;
--> statement-breakpoint
ALTER TABLE "SearchSettings" ALTER COLUMN "primaryChannelId" TYPE varchar(36);
--> statement-breakpoint
ALTER TABLE "SearchCallRecord" ALTER COLUMN "channelId" TYPE varchar(36);
--> statement-breakpoint
ALTER TABLE "SearchChannel" RENAME TO "SearchChannelRetired";
--> statement-breakpoint
CREATE TABLE "SearchChannel" (LIKE "SearchChannelRetired" INCLUDING DEFAULTS);
--> statement-breakpoint
ALTER TABLE "SearchChannel" ALTER COLUMN "id" TYPE uuid USING "id"::uuid;
--> statement-breakpoint
ALTER TABLE "SearchChannel" ADD PRIMARY KEY ("id");
--> statement-breakpoint
ALTER TABLE "SearchChannel" ADD CONSTRAINT "SearchChannel_package_fk" FOREIGN KEY ("id") REFERENCES "PiPackage"("id") ON DELETE CASCADE;
