CREATE OR REPLACE FUNCTION log_audit(
  p_user_id uuid,
  p_action text
) RETURNS void AS $$
BEGIN
  INSERT INTO audit_logs (user_id, action)
  VALUES (p_user_id, p_action);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
