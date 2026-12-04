-- R2-5: hide places whose names make clear they are not halal (pork / alcohol).
-- They stay in the DB (status 'hidden', halal_status 'not_halal') so they are
-- not re-imported and can be reviewed in admin.
UPDATE places SET status = 'hidden', halal_status = 'not_halal'
WHERE status = 'live' AND (
  LOWER(name) LIKE '%bak kut teh%' OR LOWER(name) LIKE '%pork%' OR LOWER(name) LIKE '%babi%' OR
  LOWER(name) LIKE '%char siu%' OR LOWER(name) LIKE '%siew yoke%' OR LOWER(name) LIKE '%beer%' OR
  LOWER(name) LIKE '%bar & %' OR LOWER(name) LIKE '%pub%' OR LOWER(name) LIKE '%wine%'
);

-- Never guess cuisines: a place we could not classify reads "other", not a
-- cuisine it clearly is not (e.g. a bak kut teh shop is not "malay").
UPDATE places SET cuisine = 'other' WHERE cuisine IS NULL OR TRIM(cuisine) = '';
