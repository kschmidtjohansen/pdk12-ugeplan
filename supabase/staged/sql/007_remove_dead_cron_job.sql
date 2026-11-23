-- 007: Fjern det døde cron-job "cleanup-expired-temporary-users".
-- Jobbet kalder cleanup-expired-users med en ugyldig, hårdkodet nøgle og er afvist hver nat
-- (funktionen kræver x-cron-secret). Arbejdet gøres allerede af "cleanup-expired-users-direct".
-- Kør i SQL Editor eller via Claude med Kaspers godkendelse. Sikkert at køre flere gange.
select cron.unschedule(jobid)
from cron.job
where jobname = 'cleanup-expired-temporary-users';

-- Tjek bagefter: skal give 0 rækker
-- select jobname from cron.job where jobname = 'cleanup-expired-temporary-users';
