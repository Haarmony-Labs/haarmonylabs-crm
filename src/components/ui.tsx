import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { WhatsappLogo, Phone } from "@phosphor-icons/react/dist/ssr";

export function Title({ children, actions, sub }: { children: ReactNode; actions?: ReactNode; sub?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0"><h1 className="text-[2rem] font-bold leading-[1.1] tracking-[-0.03em] md:text-[2.5rem]">{children}</h1>{sub && <div className="mt-2 max-w-[65ch] text-soft">{sub}</div>}</div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}

/** The dark band at the top of the main pages, with the lines of our logo behind it. */
export function Hero({ title, sub, actions, stats }: { title: ReactNode; sub?: ReactNode; actions?: ReactNode; stats: { label: string; value: ReactNode; note?: ReactNode; href?: string }[] }) {
  return (
    <header className="hero mb-6">
      <Image src="/mark-lines.webp" alt="" width={607} height={590} priority className="pointer-events-none absolute -right-16 -top-24 -z-10 w-[440px] max-w-none opacity-[.16] md:-right-6 md:-top-28 md:w-[520px]" />
      <div className="flex flex-wrap items-end justify-between gap-5 px-5 pb-7 pt-7 md:px-8 md:pb-9 md:pt-9">
        <div className="min-w-0"><h1 className="text-[2rem] font-bold leading-[1.08] tracking-[-0.03em] md:text-[2.75rem]">{title}</h1>{sub && <div className="mt-2.5 max-w-[60ch] text-white/80 md:text-lg">{sub}</div>}</div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      <dl className="num grid grid-cols-2 gap-px border-t border-white/10 bg-white/10 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="relative bg-teal-deep/85 px-5 py-4 transition-colors hover:bg-teal-deep/60 md:px-8">
            <dt className="text-sm font-medium text-white/70">{s.href ? <Link href={s.href} className="after:absolute after:inset-0">{s.label}</Link> : s.label}</dt>
            <dd className="mt-0.5 text-2xl font-bold tracking-tight md:text-[1.75rem]">{s.value}</dd>
            {s.note && <dd className="text-sm text-white/70">{s.note}</dd>}
          </div>))}
      </dl>
    </header>
  );
}

export const Head = ({ children, n, side }: { children: ReactNode; n?: number; side?: ReactNode }) => (
  <div className="flex items-center justify-between gap-3 px-5 pb-3 pt-5 md:px-6">
    <h2 className="flex items-center gap-2.5 text-lg font-bold tracking-tight">{children}{!!n && <span className="num grid h-6 min-w-6 place-items-center rounded-md bg-amber px-1.5 text-sm text-teal-deep">{n}</span>}</h2>{side}
  </div>
);

const tints = ["bg-teal-tint text-teal", "bg-amber-tint text-amber-ink", "bg-teal text-white", "bg-[#D3E6E9] text-teal-deep", "bg-amber text-teal-deep"];
export function Avatar({ name, small }: { name: string; small?: boolean }) {
  const tint = tints[[...name].reduce((t, c) => t + c.charCodeAt(0), 0) % tints.length];
  return <span aria-hidden className={`grid shrink-0 place-items-center font-bold ${small ? "size-9 rounded-[9px] text-sm" : "size-12 rounded-[12px] text-base tracking-normal"} ${tint}`}>{name.split(/\s+/).slice(0, 2).map((w) => [...w][0]).join("").toUpperCase()}</span>;
}

export function Field({ label, hint, children, className = "" }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-sm font-bold">{label}{hint && <span className="font-normal text-soft"> ({hint})</span>}</span>
      {children}
    </label>
  );
}

export const Options = ({ list }: { list: readonly string[] }) => list.map((x) => <option key={x}>{x}</option>);

const tones: Record<string, string> = {
  New: "bg-amber-tint text-amber-ink", Won: "bg-teal text-white", Lost: "bg-bg text-soft",
  Live: "bg-teal text-white", Closed: "bg-bg text-soft", "Waiting for advance": "bg-amber-tint text-amber-ink",
};
export const Stage = ({ stage }: { stage: string }) => (
  <span className={`inline-block whitespace-nowrap rounded-md px-2.5 py-1 text-sm font-bold leading-none ${tones[stage] ?? "bg-teal-tint text-teal"}`}>{stage}</span>
);

export const Empty = ({ children, icon }: { children: ReactNode; icon?: ReactNode }) => (
  <div className="flex items-center gap-4 px-5 pb-6 pt-2 text-soft md:px-6">{icon && <span className="grid size-12 shrink-0 place-items-center rounded-[12px] bg-teal-tint text-teal">{icon}</span>}<p className="max-w-[60ch]">{children}</p></div>
);

/** The first WhatsApp message from the ad guide, filled in for this lead. */
export function firstMessage(l: { name: string; need: string; business: string; source: string }, me: string) {
  const topic = /and CRM/i.test(l.need) ? "a website and CRM" : /crm/i.test(l.need) ? "a CRM" : "a website";
  const where = l.source === "Meta form" ? " on Instagram/Facebook" : l.source === "Website" ? " on our website" : "";
  return `Hi ${l.name.split(" ")[0]}, this is ${me} from Haarmony Labs 👋\nYou asked about ${topic}${l.business ? ` for your business (${l.business})` : ""}${where}.\nIs now a good time for a 10-minute call? Or tell me a time that suits you.\nOur work: haarmonylabs.com/work/`;
}

export function Reach({ phone, text, name }: { phone: string; text?: string; name: string }) {
  return (
    <div className="flex gap-2">
      <a className="btn btn-amber" target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${name}`}
        href={`https://wa.me/${phone.slice(1)}${text ? `?text=${encodeURIComponent(text)}` : ""}`}><WhatsappLogo size={20} weight="fill" />WhatsApp</a>
      <a className="btn btn-2" href={`tel:${phone}`} aria-label={`Call ${name}`}><Phone size={20} />Call</a>
    </div>
  );
}
