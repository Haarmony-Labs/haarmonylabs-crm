import Image from "next/image";
import Link from "next/link";
import { BookOpen, Key, SignOut } from "@phosphor-icons/react/dist/ssr";
import { logout } from "@/app/actions";
import { Nav } from "@/components/Nav";
import { Avatar } from "@/components/ui";
import { requireUser } from "@/lib/auth";
import { isDemo } from "@/lib/db";
import { newCount } from "@/lib/queries";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUser();
  const demo = isDemo(), fresh = await newCount();
  return (
    <div className="lg:grid lg:min-h-[100dvh] lg:grid-cols-[236px_minmax(0,1fr)]">
      <a href="#main" className="btn btn-amber fixed left-4 top-3 z-30 -translate-y-20 focus:translate-y-0">Skip to content</a>
      <aside className="dark-area relative z-20 overflow-clip bg-teal-deep text-white lg:sticky lg:top-0 lg:flex lg:h-[100dvh] lg:flex-col lg:py-7">
        <Image src="/mark-lines.webp" alt="" width={607} height={590} className="pointer-events-none absolute -bottom-10 -left-24 -z-10 hidden w-[380px] max-w-none opacity-[.07] lg:block" />
        <div className="flex min-h-16 items-center justify-between px-5 lg:min-h-0">
          <Image src="/logo-lockup-amber.png" alt="Haarmony Labs" width={800} height={184} priority className="h-9 w-auto" />
          <div className="flex lg:hidden"><Link href="/guide" aria-label="Guide" className="grid size-11 place-items-center text-white/75"><BookOpen size={22} /></Link>{!demo && <><Link href="/account" aria-label="Change password" className="grid size-11 place-items-center text-white/75"><Key size={22} /></Link><form action={logout}><button aria-label="Log out" className="grid size-11 place-items-center text-white/75"><SignOut size={22} /></button></form></>}</div>
        </div>
        <Nav fresh={fresh} />
        <Link href="/guide" className="mx-3 mt-auto hidden min-h-11 items-center gap-3 rounded-[10px] px-3.5 font-medium text-white/75 transition-colors hover:bg-white/8 hover:text-white lg:flex"><BookOpen size={20} />Guide</Link>
        {!demo && <Link href="/account" className="mx-3 mb-2 hidden min-h-11 items-center gap-3 rounded-[10px] px-3.5 font-medium text-white/75 transition-colors hover:bg-white/8 hover:text-white lg:flex"><Key size={20} />Change password</Link>}
        <div className="mx-3 hidden items-center gap-3 rounded-[12px] bg-white/8 p-2.5 lg:flex">
          <Avatar name={me} small />
          <span className="min-w-0 flex-1 truncate font-bold">{me}</span>
          {!demo && <form action={logout}><button aria-label="Log out" title="Log out" className="grid size-11 place-items-center rounded-[10px] text-white/75 transition-colors hover:bg-white/10 hover:text-white"><SignOut size={20} /></button></form>}
        </div>
      </aside>
      <main id="main" className="mx-auto w-full max-w-[1480px] px-4 pb-28 pt-5 md:px-8 lg:pb-14 lg:pt-8">
        {demo && <p className="mb-5 text-sm font-medium text-amber-ink">Demo mode. Every person and number here is invented, and changes disappear when the server restarts.</p>}
        {children}
      </main>
    </div>
  );
}
