import "server-only";
import { q } from "./db";
import { STALE } from "./leads";

export type Lead = {
  id: string; created_at: Date; received_at: Date; source: string; ad_id: string | null; ad: string | null; name: string; phone: string;
  business: string; city: string; need: string; budget: string; message: string; page: string; consent_text: string; stage: string; owner: string;
  value: number | null; next_follow_up: string | null; follow_up_note: string; contacted_at: Date | null;
};
const LEAD = `select l.id,l.created_at,l.received_at,l.source,l.ad_id,a.name as ad,l.name,l.phone,l.business,l.city,l.need,l.budget,l.message,l.page,
  l.consent_text,l.stage,l.owner,l.value::float8 as value,l.next_follow_up::text as next_follow_up,l.follow_up_note,l.contacted_at
  from leads l left join ads a on a.id=l.ad_id`;

export const listLeads = (search: string, owner: string) =>
  q<Lead>(`${LEAD} where ($1='' or l.name ilike $2 or l.business ilike $2 or l.city ilike $2 or ($3<>'' and l.phone like $4)) and ($5='' or l.owner=$5)
    and (l.stage not in ('Won','Lost') or l.closed_at > now() - interval '90 days' or $1<>'')
    order by l.received_at desc limit 500`,
    [search, `%${search.replace(/[\\%_]/g, "\\$&")}%`, search.replace(/\D/g, ""), `%${search.replace(/\D/g, "")}%`, owner]);
export const getLead = async (id: string) => (await q<Lead>(`${LEAD} where l.id=$1`, [id]))[0];
export const samePhone = (phone: string, id: string) =>
  q<{ id: string; name: string; stage: string }>("select id,name,stage from leads where phone=$1 and id<>$2 order by received_at desc limit 5", [phone, id]);
export const history = (id: string) =>
  q<{ id: string; at: Date; by: string; kind: string; body: string }>("select id,at,by,kind,body from activities where lead_id=$1 order by at desc limit 200", [id]);
export const followUps = (today: string) => q<Lead>(`${LEAD} where l.next_follow_up <= $1::date order by l.next_follow_up, l.received_at`, [today]);
export const uncontacted = () => q<Lead>(`${LEAD} where l.stage='New' order by l.received_at desc limit 50`);
export const noNextStep = () =>
  q<Lead>(`${LEAD} where l.stage not in ('New','Won','Lost') and l.next_follow_up is null order by l.updated_at limit 50`);
export const staleCount = async () => (await q<{ n: number }>(`select count(*)::int as n from leads where ${STALE}`))[0].n;

export type Ad = { id: string; name: string };
export const listAds = () => q<Ad>("select id,name from ads order by active desc, name");

export type AdResult = { id: string; name: string; spend: number; leads: number; qualified: number; won: number; sold: number; received: number };
export const adResults = () =>
  q<AdResult>(`select a.id, a.name,
    coalesce((select sum(amount) from ad_spend s where s.ad_id=a.id),0)::float8 as spend,
    (select count(*) from leads l where l.ad_id=a.id)::int as leads,
    (select count(*) from leads l where l.ad_id=a.id and (l.stage in ('Qualified','Call booked','Proposal sent','Won')
      or exists (select 1 from activities x where x.lead_id=l.id and x.kind='stage' and x.body in ('Qualified','Call booked','Proposal sent','Won'))))::int as qualified,
    (select count(*) from leads l where l.ad_id=a.id and l.stage='Won')::int as won,
    coalesce((select sum(p.price) from projects p join leads l on l.id=p.lead_id where l.ad_id=a.id),0)::float8 as sold,
    coalesce((select sum(y.amount) from payments y join projects p on p.id=y.project_id join leads l on l.id=p.lead_id where l.ad_id=a.id and y.paid_on is not null),0)::float8 as received
    from ads a order by spend desc, leads desc, a.name`);
export const recentSpend = () =>
  q<{ id: string; day: string; name: string; amount: number }>(`select s.id, s.day::text as day, a.name, s.amount::float8 as amount
    from ad_spend s join ads a on a.id=s.ad_id order by s.day desc, a.name limit 30`);

/** The weekly review numbers: from a day (India time) until now. */
export const numbersSince = async (from: string) =>
  (await q<{ leads: number; contacted: number; qualified: number; calls: number; proposals: number; won: number; spend: number; received: number }>(`
    with t as (select ($1::date)::timestamp at time zone 'Asia/Kolkata' as start),
    m as (select lead_id, body from activities, t where kind='stage' and at >= t.start)
    select (select count(*) from leads, t where received_at >= t.start)::int as leads,
      (select count(distinct lead_id) from m where body='Contacted')::int as contacted,
      (select count(distinct lead_id) from m where body='Qualified')::int as qualified,
      (select count(distinct lead_id) from m where body='Call booked')::int as calls,
      (select count(distinct lead_id) from m where body='Proposal sent')::int as proposals,
      (select count(distinct lead_id) from m where body='Won')::int as won,
      coalesce((select sum(amount) from ad_spend where day >= $1::date),0)::float8 as spend,
      coalesce((select sum(amount) from payments where paid_on >= $1::date),0)::float8 as received`, [from]))[0];

export type Project = {
  id: string; lead_id: string | null; name: string; client: string; type: string; stage: string; price: number; due: string | null; owner: string; notes: string; received: number;
};
const PROJECT = `select p.id,p.lead_id,p.name,p.client,p.type,p.stage,p.price::float8 as price,p.due::text as due,p.owner,p.notes,
  coalesce((select sum(amount) from payments y where y.project_id=p.id and y.paid_on is not null),0)::float8 as received from projects p`;
export const listProjects = () => q<Project>(`${PROJECT} order by (p.stage='Closed'), p.due nulls last, p.created_at desc`);
export const getProject = async (id: string) => (await q<Project>(`${PROJECT} where p.id=$1`, [id]))[0];
export const leadProjects = (id: string) => q<Project>(`${PROJECT} where p.lead_id=$1 order by p.created_at`, [id]);

export type Payment = { id: string; label: string; amount: number; due_on: string | null; paid_on: string | null; method: string; reference: string };
export const projectPayments = (id: string) =>
  q<Payment>(`select id,label,amount::float8 as amount,due_on::text as due_on,paid_on::text as paid_on,method,reference
    from payments where project_id=$1 order by coalesce(paid_on,due_on) nulls last, label`, [id]);
export const paymentsDue = (until: string) =>
  q<{ id: string; project_id: string; project: string; label: string; amount: number; due_on: string }>(`select y.id,y.project_id,p.name as project,y.label,y.amount::float8 as amount,y.due_on::text as due_on
    from payments y join projects p on p.id=y.project_id where y.paid_on is null and y.due_on <= $1::date order by y.due_on`, [until]);

/** Open leads per stage, with the value of the deals in it. */
export const pipeline = () =>
  q<{ stage: string; n: number; value: number }>("select stage, count(*)::int as n, coalesce(sum(value),0)::float8 as value from leads where stage not in ('Won','Lost') group by stage");
export const newCount = async () => (await q<{ n: number }>("select count(*)::int as n from leads where stage='New'"))[0].n;
export const dailySpend = (from: string) =>
  q<{ day: string; amount: number }>("select day::text as day, sum(amount)::float8 as amount from ad_spend where day >= $1::date group by day", [from]);

export type SavedFile = { id: string; created_at: Date; name: string; folder: string; size: number; type: string; project_id: string | null; project: string | null; by: string };
const FILE = `select f.id,f.created_at,f.name,f.folder,f.size::float8 as size,f.type,f.project_id,p.name as project,f.by
  from files f left join projects p on p.id=f.project_id where f.ready`;
export const listFiles = (folder: string, search: string) =>
  q<SavedFile>(`${FILE} and ($1='' or f.folder=$1) and ($2='' or f.name ilike $3 or p.name ilike $3) order by f.folder, f.name limit 500`,
    [folder, search, `%${search.replace(/[\\%_]/g, "\\$&")}%`]);
export const projectFiles = (id: string) => q<SavedFile>(`${FILE} and f.project_id=$1 order by f.name`, [id]);
export const folderCounts = () => q<{ folder: string; n: number; size: number }>("select folder, count(*)::int as n, coalesce(sum(size),0)::float8 as size from files where ready group by folder");
