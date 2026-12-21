/*
# Rate-limit contact form submissions

1. Purpose
- Prevent abuse of the public contact form: at most 5 messages per sender
  email address per rolling 24-hour window.

2. Changes
- New function `check_message_rate_limit()` (plpgsql, trigger function).
- New trigger `messages_rate_limit_trigger` on `messages` BEFORE INSERT.

3. Security
- Function is SECURITY DEFINER so the count query sees all rows regardless of
  the inserting role's RLS.
- EXECUTE is revoked from PUBLIC and anon; the trigger fires server-side only,
  so no direct EXECUTE grant is needed by any role.
- A failed check raises a plain, understandable error shown to the visitor.
*/
CREATE OR REPLACE FUNCTION check_message_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  recent_count integer;
BEGIN
  SELECT count(*) INTO recent_count
  FROM messages
  WHERE email = NEW.email
    AND created_at > now() - interval '24 hours';

  IF recent_count >= 5 THEN
    RAISE EXCEPTION 'Limite d''envoi atteinte : 5 messages maximum par 24 heures.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS messages_rate_limit_trigger ON messages;
CREATE TRIGGER messages_rate_limit_trigger
BEFORE INSERT ON messages
FOR EACH ROW EXECUTE FUNCTION check_message_rate_limit();

REVOKE EXECUTE ON FUNCTION check_message_rate_limit() FROM PUBLIC, anon;
