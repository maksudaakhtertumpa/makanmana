-- Better Auth v1.7.29 expects OAuth-related columns on "account".
-- MakanMana is email + password only, but the schema check requires
-- these columns to exist, so add them as nullable.

ALTER TABLE "account" ADD COLUMN "accessToken" text;
ALTER TABLE "account" ADD COLUMN "refreshToken" text;
ALTER TABLE "account" ADD COLUMN "idToken" text;
ALTER TABLE "account" ADD COLUMN "accessTokenExpiresAt" text;
ALTER TABLE "account" ADD COLUMN "refreshTokenExpiresAt" text;
ALTER TABLE "account" ADD COLUMN "scope" text;
