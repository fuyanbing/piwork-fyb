-- The channel rows of the model-plugin credential era. They were retired by
-- 0032 and only ever held the encrypted keys of that time; nothing reads them.
DROP TABLE IF EXISTS "SearchChannelRetired";
--> statement-breakpoint
ALTER TABLE "SearchChannel" DROP COLUMN IF EXISTS "credentialRef";
--> statement-breakpoint
ALTER TABLE "SearchChannel" DROP CONSTRAINT IF EXISTS "SearchChannel_credentialRef_ModelProviderPlugin_id_fk";
