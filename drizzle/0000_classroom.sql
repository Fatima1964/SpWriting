CREATE TABLE accounts (
  id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE, name TEXT NOT NULL,
  role TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, revision INTEGER NOT NULL DEFAULT 1
);
--> statement-breakpoint
CREATE TABLE sessions (
  token TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id), revision INTEGER NOT NULL, expires BIGINT NOT NULL
);
--> statement-breakpoint
CREATE TABLE attempts (
  bucket TEXT PRIMARY KEY, count INTEGER NOT NULL, expires BIGINT NOT NULL
);
--> statement-breakpoint
CREATE TABLE work (
  student TEXT NOT NULL REFERENCES accounts(id), lesson INTEGER NOT NULL, status TEXT NOT NULL,
  answer TEXT NOT NULL, practice TEXT NOT NULL, checks TEXT NOT NULL DEFAULT '[]', feedback TEXT NOT NULL DEFAULT '',
  mission_answer TEXT NOT NULL DEFAULT '', mission_checks TEXT NOT NULL DEFAULT '[]', mission_feedback TEXT NOT NULL DEFAULT '',
  version INTEGER NOT NULL DEFAULT 1, updated BIGINT NOT NULL, PRIMARY KEY(student,lesson)
);
--> statement-breakpoint
CREATE TABLE notebook (
  student TEXT NOT NULL REFERENCES accounts(id), lesson INTEGER NOT NULL,
  phase TEXT NOT NULL, step INTEGER NOT NULL, content TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1, PRIMARY KEY(student,lesson,phase,step)
);
