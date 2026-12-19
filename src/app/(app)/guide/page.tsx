import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowSquareOut } from "@phosphor-icons/react/dist/ssr";
import { Title } from "@/components/ui";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Guide" };

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-bold text-teal underline underline-offset-4">{children}<ArrowSquareOut size={16} aria-label="(opens in a new tab)" /></a>
);
const In = ({ href, children }: { href: string; children: ReactNode }) => <Link href={href} className="font-bold text-teal underline underline-offset-4">{children}</Link>;

const Steps = ({ items }: { items: ReactNode[] }) => (
  <ol className="space-y-4">
    {items.map((x, i) => (
      <li key={i} className="grid grid-cols-[2rem_1fr] gap-3"><span aria-hidden className="num grid size-8 place-items-center rounded-[9px] bg-teal-tint font-bold text-teal">{i + 1}</span><div className="pt-1">{x}</div></li>
    ))}
  </ol>
);

const sections: { id: string; title: string; body: ReactNode }[] = [
  { id: "setup", title: "Set up Meta once", body: <Steps items={[
    <>Open <Out href="https://business.facebook.com">Meta Business Suite</Out> and check that the Haarmony Labs Facebook Page and Instagram are both in the same business portfolio.</>,
    <>Create the ad account with country India, currency INR and time zone Asia/Kolkata. Choose carefully, because these are hard to change later.</>,
    <>Give both partners access to the Page and the ad account in the portfolio settings. If one of you cannot see leads, check <b>Leads access</b> there too.</>,
    <>Create one Instant Form for each ad. Keep the questions from our ad guide, because the CRM reads name, phone, city, business, need and budget from them.</>,
    <>In the form, use the privacy link <b className="break-words">https://haarmonylabs.com/privacy/</b>.</>,
    <>Install the Meta Business Suite app on both phones and turn on notifications for new leads.</>,
  ]} /> },
  { id: "leads", title: "Bring leads into the CRM", body: <>
    <p className="mb-5 rounded-[12px] bg-amber-tint px-4 py-3 text-amber-ink">Meta leads do not arrive here by themselves yet. Do this every day while ads are running. Leads from the website form do arrive by themselves.</p>
    <Steps items={[
      <>In Meta Business Suite, open <b>All tools</b>, then <b>Instant forms</b>.</>,
      <>Click <b>Download</b> next to the form. Choose new leads or a date range, then <b>CSV</b>. Do not use the Leads Center download, because it can leave out answers.</>,
      <>Do not open the file in Excel. Excel changes phone numbers.</>,
      <>Open <In href="/leads/import">Import from Meta</In>, choose the file and click <b>Import leads</b>.</>,
      <>Repeat for the second form. Uploading the same file twice is safe, because leads already here are not added again.</>,
    ]} />
    <p className="mt-5 text-soft">Meta keeps leads for download for 90 days only, so do not leave them there.</p>
  </> },
  { id: "reply", title: "Reply and follow up", body: <Steps items={[
    <>When Meta notifies you, message the person within 15 minutes. You do not need to wait for the import.</>,
    <>For a lead that is in the CRM, open it from <In href="/leads">Leads</In> and click <b>WhatsApp</b>. The first message is already written.</>,
    <>Move the lead to <b>Contacted</b>, choose who looks after it and set the next follow-up date.</>,
    <>No reply in 2 hours: call once. Then follow up on day 2 and day 5, and stop politely.</>,
    <>Check <In href="/">Today</In> each morning. It shows new leads and follow-ups that are due.</>,
  ]} /> },
  { id: "stages", title: "What each stage means", body: (
    <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
      {[["New", "Nobody has replied yet."], ["Contacted", "You sent a message or called."], ["Qualified", "Real need, and the budget and timing fit."], ["Call booked", "A day and time are agreed."],
        ["Proposal sent", "They have our price in writing."], ["Won", "They said yes. Add a project next."], ["Lost", "They said no or stopped replying."]].map(([t, d]) => <div key={t}><dt className="font-bold">{t}</dt><dd className="text-soft">{d}</dd></div>)}
    </dl>) },
  { id: "ads", title: "Track what ads cost", body: <Steps items={[
    <>Open <Out href="https://adsmanager.facebook.com">Ads Manager</Out> and note yesterday&apos;s spend for each ad.</>,
    <>On <In href="/ads">Ads</In>, use <b>Log spend</b> for each ad. Enter the amount before GST.</>,
    <>Ad names here must match Ads Manager exactly. Importing leads adds missing ads for you.</>,
    <>Judge an ad by its <b>cost per qualified lead</b>, not by the number of leads. Change nothing in the first 3 days.</>,
  ]} /> },
  { id: "money", title: "After a client says yes", body: <Steps items={[
    <>Open the lead, move it to <b>Won</b> and add a project with its price and payment plan.</>,
    <>When money arrives, mark that payment as received on the project in <In href="/projects">Projects</In>. It then shows in Money too.</>,
    <>Record tools, hosting and other costs on <In href="/money">Money</In>.</>,
    <>Save the signed agreement, logo and photos on <In href="/files">Files</In>. Never save passwords here.</>,
  ]} /> },
  { id: "problems", title: "When something goes wrong", body: (
    <dl className="space-y-5">
      {([["The import says columns are missing", "Download the file again from Instant forms and upload it unchanged."],
        ["Some rows were skipped", "Meta test leads and wrong phone numbers are skipped. The message after the import tells you which rows."],
        ["I cannot see leads in Meta", "Ask the person who owns the business portfolio to give you access to the Page and to its leads."],
        ["A lead is not linked to the right ad", "Check that the ad name on the Ads page is exactly the same as in Ads Manager."],
        ["I forgot my CRM password", "Your partner can set a new one from the project folder on the computer. The steps are in the CRM's README file."]] as const).map(([t, d]) => <div key={t}><dt className="font-bold">{t}</dt><dd className="mt-1 text-soft">{d}</dd></div>)}
    </dl>) },
  { id: "automatic", title: "Automatic Meta leads", body: <>
    <p>Meta can send each lead to the CRM the moment a form is filled. This is not built yet. It needs:</p>
    <ul className="my-4 list-disc space-y-2 pl-5">
      <li>A Meta developer app connected to our Page</li>
      <li>Permission for that app to read our leads, given by a person who can advertise on the Page</li>
      <li>A small addition to this CRM that receives the leads</li>
    </ul>
    <p className="text-soft">Importing the file works without any of this, so ads can start now.</p>
  </> },
];

export default async function GuidePage() {
  await requireUser();
  return (
    <>
      <Title sub="How to get leads from Facebook and Instagram into the CRM, and how to run everything after that.">Guide</Title>
      <div className="grid items-start gap-6 xl:grid-cols-[240px_minmax(0,760px)]">
        <nav aria-label="On this page" className="panel p-3 xl:sticky xl:top-8">
          <ul className="grid sm:grid-cols-2 xl:grid-cols-1">{sections.map((s) => <li key={s.id}><a href={`#${s.id}`} className="flex min-h-11 items-center rounded-[10px] px-3 font-medium transition-colors hover:bg-teal-tint hover:text-teal">{s.title}</a></li>)}</ul>
        </nav>
        <div className="space-y-6">
          {sections.map((s) => <section key={s.id} id={s.id} aria-labelledby={`${s.id}-h`} className="panel scroll-mt-6 p-5 leading-relaxed md:p-8"><h2 id={`${s.id}-h`} className="mb-5 text-xl font-bold tracking-tight md:text-2xl">{s.title}</h2>{s.body}</section>)}
        </div>
      </div>
    </>
  );
}
