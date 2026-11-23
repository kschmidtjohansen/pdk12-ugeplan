-- Set up cron job to run the cleanup function daily at 2 AM
SELECT cron.schedule(
  'cleanup-expired-temporary-users',
  '0 2 * * *', -- Daily at 2 AM
  $$
  SELECT
    net.http_post(
        url:='https://cyuyrpwtkljfiqwgasmn.supabase.co/functions/v1/cleanup-expired-users',
        headers:='{"Content-Type": "application/json", "Authorization": "Bearer <fjernet: ugyldig nøgle, jobbet afmeldes i staged/sql/007>"}'::jsonb,
        body:=concat('{"scheduled": true, "time": "', now(), '"}')::jsonb
    ) as request_id;
  $$
);