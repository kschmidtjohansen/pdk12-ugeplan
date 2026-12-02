// Staged SQL-test for 008_employee_loans (kører i PGlite, rører ikke databasen).
// Kør: npx -y -p @electric-sql/pglite node supabase/staged/tests/008_employee_loans.test.mjs
// (eller npm i --no-save @electric-sql/pglite først)
import { PGlite } from '@electric-sql/pglite';
import fs from 'node:fs';
const SQL = new URL('../sql/', import.meta.url);
const db = new PGlite();
const stub = `
CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role;
CREATE SCHEMA auth; CREATE SCHEMA cron;
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$ SELECT nullif(current_setting('test.uid', true),'')::uuid $$;
GRANT USAGE ON SCHEMA auth TO authenticated; GRANT EXECUTE ON FUNCTION auth.uid() TO authenticated;
CREATE TABLE cron.jobs(name text, sched text, cmd text);
CREATE FUNCTION cron.schedule(a text,b text,c text) RETURNS bigint LANGUAGE sql AS $$ INSERT INTO cron.jobs VALUES(a,b,c) RETURNING 1 $$;
CREATE FUNCTION cron.unschedule(a text) RETURNS boolean LANGUAGE sql AS $$ DELETE FROM cron.jobs WHERE name=a RETURNING true $$;
CREATE TYPE public.user_role AS ENUM ('super_admin','administrator','skadeleder','servicemedarbejder','fugttekniker','vikar');
CREATE TYPE public.ustatus AS ENUM ('active','inactive','on_leave','terminated');
CREATE TABLE public.departments(id uuid primary key, name text);
CREATE TABLE public.sub_departments(id uuid primary key, department_id uuid references public.departments, name text);
CREATE TABLE public.profiles(id uuid primary key, name text, job_title text, is_demo boolean default false, status public.ustatus default 'active');
CREATE TABLE public.user_roles(id uuid default gen_random_uuid(), user_id uuid, role public.user_role);
CREATE TABLE public.user_access(id uuid primary key default gen_random_uuid(), user_id uuid references public.profiles on delete cascade, department_id uuid references public.departments on delete cascade, sub_department_id uuid references public.sub_departments on delete cascade, created_at timestamptz default now(), unique(user_id,department_id,sub_department_id));
CREATE TABLE public.notifications(id uuid default gen_random_uuid(), user_id uuid not null, type text not null, title text not null, message text not null, link text, read boolean default false);
GRANT USAGE ON SCHEMA public TO authenticated; GRANT SELECT ON ALL TABLES IN SCHEMA public TO authenticated;
`;
await db.exec(stub);
const id = n => `00000000-0000-0000-0000-${String(n).padStart(12,'0')}`;
const U = { kasper:id(1), ole:id(2), A:id(3), B:id(4), C:id(5), X:id(6), torben:id(7), bo:id(8), D:id(9), E:id(10), it:id(11), K12:id(12), other:id(13) };
const D12=id(112), D06=id(106), D02=id(102), BRAND=id(201), VS=id(202);
await db.exec(`INSERT INTO departments VALUES ('${D12}','Afd. 12'),('${D06}','Afd. 06'),('${D02}','Afd. 02');
INSERT INTO sub_departments VALUES ('${BRAND}','${D02}','Brand'),('${VS}','${D02}','Vand og Skimmel');`);
for (const [k,v] of Object.entries(U)) await db.query(`INSERT INTO profiles(id,name) VALUES($1,$2)`,[v,k]);
const role = (u,r)=>db.query(`INSERT INTO user_roles(user_id,role) VALUES($1,$2)`,[u,r]);
const acc = (u,d,s=null)=>db.query(`INSERT INTO user_access(user_id,department_id,sub_department_id) VALUES($1,$2,$3)`,[u,d,s]);
await role(U.kasper,'administrator'); await acc(U.kasper,D12); await acc(U.K12,D12); await role(U.K12,'servicemedarbejder');
await role(U.ole,'administrator'); await acc(U.ole,D06);
for (const e of ['A','B','C']) { await role(U[e],'servicemedarbejder'); await acc(U[e],D06); }
await role(U.X,'administrator'); await acc(U.X,D06);
await role(U.torben,'administrator'); await acc(U.torben,D02,VS); await acc(U.E,D02,VS); await role(U.E,'fugttekniker');
await role(U.bo,'administrator'); await acc(U.bo,D02,BRAND); await acc(U.D,D02,BRAND); await role(U.D,'servicemedarbejder');
await role(U.it,'super_admin'); await role(U.other,'administrator');
await db.exec(fs.readFileSync(new URL('008_employee_loans.sql', SQL),'utf8'));
await db.exec(fs.readFileSync(new URL('009_employee_loans_until.sql', SQL),'utf8'));

let pass=0, fail=0;
const as = async (u, sql, params=[]) => {
  await db.exec(`SET test.uid = '${u ?? ''}'; SET ROLE authenticated;`);
  try { return await db.query(sql, params); } finally { await db.exec('RESET ROLE'); }
};
const ok = (name, cond) => { cond ? pass++ : fail++; console.log((cond?'✓ ':'✗ ')+name); };
const throws = async (name, fn, re) => { try { await fn(); ok(name+' (kastede ikke)', false); } catch(e){ ok(name+' → '+e.message, re ? re.test(e.message) : true); } };
const today = (await db.query(`SELECT public.loan_today() d`)).rows[0].d;
const iso = (d, add=0) => { const x=new Date(d); x.setUTCDate(x.getUTCDate()+add); return x.toISOString().slice(0,10); };
const T = iso(today), T10 = iso(today,10);
const create = (u, kind, ids, fd, fs_, td, ts, s=T, e=T10) => as(u, `SELECT public.create_employee_loans($1,$2::uuid[],$3,$4,$5,$6,$7::date,$8::date,'note') b`, [kind, ids, fd, fs_, td, ts, s, e]);
const loans = async (where='true') => (await db.query(`SELECT * FROM employee_loans WHERE ${where} ORDER BY created_at`)).rows;
const notif = async u => (await db.query(`SELECT title, message FROM notifications WHERE user_id=$1`,[u])).rows;

// Eksempel 1
await create(U.kasper,'request',[U.A,U.B,U.C],D06,null,D12,null);
let L = await loans(`to_department_id='${D12}'`);
ok('Kasper anmoder om 3 fra afd. 06 → 3 afventende', L.length===3 && L.every(l=>l.status==='pending' && l.direction==='request'));
ok('Ole (admin 06) får notifikation', (await notif(U.ole)).some(n=>/Afd. 12 vil gerne låne 3 medarbejder\(e\) fra Afd. 06/.test(n.message)));
ok('Admin X i 06 får også notifikation', (await notif(U.X)).length===1);
await throws('Kasper kan ikke selv godkende', ()=>as(U.kasper,`SELECT respond_employee_loans($1::uuid[], true)`,[L.map(l=>l.id)]), /besvare/);
await throws('Fremmed admin kan ikke godkende', ()=>as(U.other,`SELECT respond_employee_loans($1::uuid[], true)`,[L.map(l=>l.id)]), /besvare/);
let r = await as(U.ole,`SELECT respond_employee_loans($1::uuid[], true) n`,[L.slice(0,2).map(l=>l.id)]);
ok('Ole godkender 2', r.rows[0].n===2);
await as(U.ole,`SELECT respond_employee_loans($1::uuid[], false)`,[[L[2].id]]);
L = await loans(`to_department_id='${D12}'`);
ok('2 aktive, 1 afvist', L.filter(l=>l.status==='active').length===2 && L[2].status==='declined');
let ua = (await db.query(`SELECT * FROM user_access WHERE loan_id IS NOT NULL`)).rows;
ok('A og B har lånt adgang til afd. 12 (begge steder)', ua.length===2 && ua.every(x=>x.department_id===D12) && (await db.query(`SELECT 1 FROM user_access WHERE user_id=$1 AND department_id=$2 AND loan_id IS NULL`,[U.A,D06])).rows.length===1);
ok('A får besked om udlån', (await notif(U.A)).some(n=>n.title==='Du er udlånt'));
ok('Kasper får besked om godkendt og afvist', (await notif(U.kasper)).length===3);
await throws('Admin kan ikke lånes', ()=>create(U.kasper,'request',[U.X],D06,null,D12,null), /administrator/);
await throws('Overlappende lån afvises', ()=>create(U.kasper,'request',[U.A],D06,null,D12,null), /allerede et lån/);
await throws('Kasper kan ikke anmode til afd. 06', ()=>create(U.kasper,'request',[U.A],D06,null,D06,null), /samme afdeling|administrator for/);
await throws('Kasper kan ikke låne til en fremmed afd.', ()=>create(U.kasper,'request',[U.D],D02,BRAND,D06,null), /administrator for/);
await throws('Lånt medarbejder kan ikke videreudlånes fra 12', ()=>create(U.kasper,'offer',[U.A],D12,null,D02,null), /hører ikke til/);
// Kasper udlåner fra egen afdeling
await create(U.kasper,'offer',[U.K12],D12,null,D06,null);
let off = (await loans(`user_id='${U.K12}'`))[0];
ok('Udlån er et tilbud, afventer modtager', off.status==='pending' && off.direction==='offer');
await throws('Kasper kan ikke acceptere eget tilbud', ()=>as(U.kasper,`SELECT respond_employee_loans($1::uuid[], true)`,[[off.id]]), /besvare/);
await as(U.ole,`SELECT respond_employee_loans($1::uuid[], true)`,[[off.id]]);
ok('Ole accepterer tilbud → aktivt', (await loans(`id='${off.id}'`))[0].status==='active');

// Eksempel 2: underafdelinger
await create(U.torben,'request',[U.D],D02,BRAND,D02,VS);
let ld = (await loans(`user_id='${U.D}'`))[0];
ok('Bo (Brand) får anmodningen', (await notif(U.bo)).some(n=>/Vand og Skimmel vil gerne låne 1/.test(n.message)));
ok('Torben får ikke sin egen notifikation', (await notif(U.torben)).length===0);
await throws('Torben kan ikke godkende fra Brand', ()=>as(U.torben,`SELECT respond_employee_loans($1::uuid[], true)`,[[ld.id]]), /besvare/);
await as(U.bo,`SELECT respond_employee_loans($1::uuid[], true)`,[[ld.id]]);
ok('D har adgang til Vand og Skimmel via lån', (await db.query(`SELECT 1 FROM user_access WHERE user_id=$1 AND sub_department_id=$2 AND loan_id=$3`,[U.D,VS,ld.id])).rows.length===1);
await create(U.torben,'offer',[U.E],D02,VS,D02,BRAND);
ok('Torben udlåner E til Brand → afventer Bo', (await loans(`user_id='${U.E}'`))[0].status==='pending');

// IT Support uden anmodning
await create(U.it,'request',[U.C],D06,null,D02,BRAND);
let lc = (await loans(`user_id='${U.C}' AND to_department_id='${D02}'`))[0];
ok('IT Support: direkte og aktivt med det samme', lc.direction==='direct' && lc.status==='active');
ok('IT Support: begge sider får besked', (await notif(U.ole)).some(n=>/IT Support har udlånt/.test(n.message)) && (await notif(U.bo)).some(n=>/IT Support har lånt/.test(n.message)));

// Fremtidigt lån
await create(U.it,'request',[U.B],D06,null,D02,VS, iso(today,3), iso(today,6));
let lf = (await loans(`user_id='${U.B}' AND to_department_id='${D02}'`))[0];
ok('Fremtidigt lån er godkendt men ikke aktivt', lf.status==='approved' && (await db.query(`SELECT 1 FROM user_access WHERE loan_id=$1`,[lf.id])).rows.length===0);
await db.query(`UPDATE employee_loans SET starts_on=$1 WHERE id=$2`,[T,lf.id]);
await db.query(`SELECT process_employee_loans()`);
ok('Jobbet aktiverer det på startdagen', (await loans(`id='${lf.id}'`))[0].status==='active');

// Forlæng
const la = L[0];
await as(U.kasper,`SELECT extend_employee_loan($1,$2::date)`,[la.id, iso(today,20)]);
ok('Låner (Kasper) kan forlænge direkte', (await loans(`id='${la.id}'`))[0].ends_on.toISOString().slice(0,10)===iso(today,20));
await as(U.ole,`SELECT extend_employee_loan($1,$2::date)`,[la.id, iso(today,30)]);
ok('Afgiver (Ole) kan forlænge direkte', (await loans(`id='${la.id}'`))[0].ends_on.toISOString().slice(0,10)===iso(today,30));
await throws('Fremmed admin kan ikke forlænge', ()=>as(U.other,`SELECT extend_employee_loan($1,$2::date)`,[la.id, iso(today,40)]), /ændre/);
await throws('Forkortelse via forlæng afvises', ()=>as(U.kasper,`SELECT extend_employee_loan($1,$2::date)`,[la.id, iso(today,5)]), /efter den nuværende/);
ok('009: adgangsrækken følger forlængelsen (loan_until)', (await db.query(`SELECT loan_until FROM user_access WHERE loan_id=$1`,[la.id])).rows[0].loan_until.toISOString().slice(0,10)===iso(today,30));
ok('009: ny lånerække får loan_until ved start', (await db.query(`SELECT count(*)::int n FROM user_access WHERE loan_id IS NOT NULL AND loan_until IS NULL`)).rows[0].n===0);
ok('A får besked om forlængelse', (await notif(U.A)).some(n=>n.title==='Lån forlænget'));

// Udløb
await db.query(`UPDATE employee_loans SET ends_on=$1, starts_on=$1 WHERE id=$2`,[iso(today,-1), la.id]);
await db.query(`SELECT process_employee_loans()`);
ok('Udløbet lån afsluttes og adgang fjernes', (await loans(`id='${la.id}'`))[0].status==='ended' && (await db.query(`SELECT 1 FROM user_access WHERE loan_id=$1`,[la.id])).rows.length===0);
ok('A beholder sin faste adgang til 06', (await db.query(`SELECT 1 FROM user_access WHERE user_id=$1 AND department_id=$2`,[U.A,D06])).rows.length===1);

// Afslut tidligt
await as(U.kasper,`SELECT end_employee_loan($1)`,[L[1].id]);
ok('Kasper afslutter B-lånet tidligt', (await loans(`id='${L[1].id}'`))[0].status==='ended');
await throws('Afsluttet lån kan ikke afsluttes igen', ()=>as(U.kasper,`SELECT end_employee_loan($1)`,[L[1].id]), /allerede/);

// Lister og RLS
let lst = (await as(U.ole,`SELECT * FROM list_employee_loans()`)).rows;
ok('Ole ser lån hvor 06 er part', lst.length>0 && lst.every(x=>x.from_department_id===D06 || x.to_department_id===D06));
let bo = (await as(U.bo,`SELECT * FROM list_employee_loans()`)).rows;
ok('Bo kan besvare Torbens tilbud', bo.some(x=>x.user_id===U.E && x.can_respond));
ok('Torben kan ikke besvare sit eget tilbud', (await as(U.torben,`SELECT * FROM list_employee_loans()`)).rows.some(x=>x.user_id===U.E && !x.can_respond && x.can_manage));
ok('Medarbejder ser egne lån', (await as(U.C,`SELECT * FROM list_employee_loans()`)).rows.every(x=>x.user_id===U.C));
ok('RLS: fremmed admin ser ingen rækker', (await as(U.other,`SELECT * FROM employee_loans`)).rows.length===0);
ok('RLS: Ole ser rækker direkte', (await as(U.ole,`SELECT * FROM employee_loans`)).rows.length>0);
await throws('Direkte insert er blokeret', ()=>as(U.ole,`INSERT INTO employee_loans(batch_id,user_id,from_department_id,to_department_id,direction,starts_on,ends_on,requested_by) VALUES (gen_random_uuid(),$1,$2,$3,'direct',now(),now(),$1)`,[U.A,D06,D12]), /permission|policy/);
await throws('Intern funktion er lukket', ()=>as(U.ole,`SELECT loan_activate($1)`,[la.id]), /permission/);
let le = (await as(U.kasper,`SELECT * FROM list_loanable_employees($1,null)`,[D06])).rows;
ok('Lånbare i 06: A,B,C uden admin X og Ole', le.map(x=>x.name).sort().join()==='A,B,C');
await throws('Ikke-admin kan ikke liste lånbare', ()=>as(U.A,`SELECT * FROM list_loanable_employees($1,null)`,[D06]), /administratorer/);
let mu = (await as(U.torben,`SELECT * FROM list_loan_manageable_units()`)).rows;
ok('Torben kan styre Vand og Skimmel (ikke hele 02)', mu.length===1 && mu[0].sub_department_id===VS);
ok('Kasper kan styre afd. 12', (await as(U.kasper,`SELECT * FROM list_loan_manageable_units()`)).rows.map(x=>x.name).join()==='Afd. 12');
ok('Cron-job er planlagt', (await db.query(`SELECT * FROM cron.jobs`)).rows.length===1);
await db.exec(fs.readFileSync(new URL('008_employee_loans_rollback.sql', SQL),'utf8'));
ok('Rollback fjerner tabel, kolonne og job', (await db.query(`SELECT to_regclass('public.employee_loans') t`)).rows[0].t===null && (await db.query(`SELECT count(*)::int n FROM information_schema.columns WHERE table_name='user_access' AND column_name='loan_id'`)).rows[0].n===0 && (await db.query(`SELECT * FROM cron.jobs`)).rows.length===0);
ok('Rollback bevarer fast adgang', (await db.query(`SELECT count(*)::int n FROM user_access`)).rows[0].n===11);
console.log(`\n${pass} bestået, ${fail} fejlet`);
process.exit(fail?1:0);
