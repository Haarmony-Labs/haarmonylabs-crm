import type { Run } from "./db";

// Every rupee in or out: what the partners write down, plus client payments marked as received on a project.
// Daily ad spend is not here, because the cash leaves when Meta is topped up.
const FLOW = `(select id, day, kind, category, amount, note, paid_by, created_at, null::uuid as project_id from money
  union all select y.id, y.paid_on, 'in', 'Client payment', y.amount, p.name || ', ' || y.label, '', null, p.id
  from payments y join projects p on p.id = y.project_id where y.paid_on is not null) f`;

export type Entry = { id: string; day: string; kind: "in" | "out"; category: string; amount: number; note: string; paid_by: string; project_id: string | null };

export const monthEntries = (run: Run, month: string) =>
  run<Entry>(`select id, day::text as day, kind, category, amount::float8 as amount, note, paid_by, project_id from ${FLOW}
    where day >= $1::date and day < $1::date + interval '1 month' order by day desc, created_at desc nulls last, id`, [month + "-01"]);

export const totals = async (run: Run) =>
  (await run<{ came: number; went: number }>(`select coalesce(sum(amount) filter (where kind='in'),0)::float8 as came,
    coalesce(sum(amount) filter (where kind='out'),0)::float8 as went from ${FLOW}`))[0];

export const monthTotals = (run: Run, from: string, to: string) =>
  run<{ month: string; came: number; went: number }>(`select to_char(day,'YYYY-MM') as month, coalesce(sum(amount) filter (where kind='in'),0)::float8 as came,
    coalesce(sum(amount) filter (where kind='out'),0)::float8 as went from ${FLOW}
    where day >= $1::date and day < $2::date + interval '1 month' group by 1`, [from + "-01", to + "-01"]);

export const listBudgets = (run: Run) => run<{ category: string; amount: number }>("select category, amount::float8 as amount from budgets");
