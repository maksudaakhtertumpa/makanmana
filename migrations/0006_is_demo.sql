-- Demo flag: the 5 seeded sample places are marked as demo so they can be
-- removed from the live database with `npm run delete-demo` once real
-- data replaces them.

ALTER TABLE places ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 0;
UPDATE places SET is_demo = 1 WHERE id IN (1, 2, 3, 4, 5);
