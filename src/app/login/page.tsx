import type { Metadata } from "next";
import Image from "next/image";
import { login } from "@/app/actions";
import { Form } from "@/components/Form";
import { PasswordField } from "@/components/PasswordField";
import { Field } from "@/components/ui";

export const metadata: Metadata = { title: "Log in" };

export default function LoginPage() {
  return (
    <main className="grid min-h-[100dvh] grid-rows-[auto_1fr] bg-card lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:grid-rows-1 lg:p-3">
      <section className="hero flex flex-col justify-between gap-10 !rounded-none px-6 pb-9 pt-7 lg:!rounded-[20px] lg:p-12">
        <Image src="/mark-lines.webp" alt="" width={607} height={590} priority className="pointer-events-none absolute -right-24 -top-16 -z-10 w-[360px] max-w-none opacity-25 lg:-right-[14%] lg:top-[9%] lg:w-[78%] lg:opacity-[.42]" />
        <Image src="/logo-lockup-amber.png" alt="Haarmony Labs" width={800} height={184} priority className="h-10 w-auto self-start lg:h-12" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-gradient-to-t from-teal-deep from-35% to-transparent" />
        <div>
          <p className="max-w-[13ch] text-[2.25rem] font-bold leading-[1.05] tracking-[-0.035em] lg:text-[clamp(3rem,4.6vw,4.5rem)]">Leads, work and money in one place.</p>
        </div>
      </section>
      <section className="grid content-start justify-items-center px-6 py-10 lg:content-center">
        <div className="rise w-full max-w-[400px]">
          <h1 className="text-[2rem] font-bold leading-tight tracking-[-0.03em]">Log in</h1>
          <p className="mb-8 mt-2 text-soft">For the two partners only.</p>
          <Form action={login} submit="Log in" className="space-y-5 [&_.btn]:min-h-[52px] [&_.btn]:w-full [&_.btn]:text-lg">
            <Field label="Email"><input className="field !min-h-[52px]" name="email" type="email" autoComplete="username" required /></Field>
            <PasswordField />
          </Form>
        </div>
      </section>
    </main>
  );
}
