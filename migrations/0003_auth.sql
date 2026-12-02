-- Better Auth tables (email + password only) in D1
-- Generated from better-auth v1.7.29 with the d1 adapter; extra columns:
--   user.role (user / admin), user.language (en / ms)

CREATE TABLE IF NOT EXISTS "user" (
	"id" text PRIMARY KEY,
	"name" text NOT NULL,
	"email" text NOT NULL UNIQUE,
	"emailVerified" integer NOT NULL DEFAULT 0,
	"image" text,
	"createdAt" text NOT NULL DEFAULT (datetime('now')),
	"updatedAt" text NOT NULL DEFAULT (datetime('now')),
	"role" text NOT NULL DEFAULT 'user',
	"language" text NOT NULL DEFAULT 'en'
);

CREATE TABLE IF NOT EXISTS "session" (
	"id" text PRIMARY KEY,
	"userId" text NOT NULL,
	"token" text NOT NULL UNIQUE,
	"expiresAt" text NOT NULL,
	"createdAt" text NOT NULL DEFAULT (datetime('now')),
	"updatedAt" text NOT NULL DEFAULT (datetime('now')),
	"ipAddress" text,
	"userAgent" text,
	FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "account" (
	"id" text PRIMARY KEY,
	"userId" text NOT NULL,
	"accountId" text NOT NULL,
	"providerId" text NOT NULL,
	"password" text,
	"createdAt" text NOT NULL DEFAULT (datetime('now')),
	"updatedAt" text NOT NULL DEFAULT (datetime('now')),
	FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS "verification" (
	"id" text PRIMARY KEY,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expiresAt" text NOT NULL,
	"createdAt" text NOT NULL DEFAULT (datetime('now')),
	"updatedAt" text NOT NULL DEFAULT (datetime('now'))
);
