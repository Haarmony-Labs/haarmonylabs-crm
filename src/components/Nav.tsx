"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Briefcase, FolderOpen, Megaphone, SunHorizon, UsersThree, Wallet } from "@phosphor-icons/react";

const items = [
  { href: "/", label: "Today", icon: SunHorizon },
  { href: "/leads", label: "Leads", icon: UsersThree },
  { href: "/projects", label: "Projects", icon: Briefcase },
  { href: "/money", label: "Money", icon: Wallet },
  { href: "/ads", label: "Ads", icon: Megaphone },
  { href: "/files", label: "Files", icon: FolderOpen },
];

export function Nav({ fresh }: { fresh: number }) {
  const path = usePathname();
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-6 border-t border-white/10 bg-teal-deep pb-[env(safe-area-inset-bottom)] lg:static lg:mt-9 lg:flex lg:flex-col lg:gap-1 lg:border-0 lg:bg-transparent lg:px-3">
      {items.map(({ href, label, icon: Icon }) => {
        const on = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined}
            className={`relative flex flex-col items-center gap-1 py-2.5 text-[13px] font-bold transition-colors lg:min-h-12 lg:flex-row lg:gap-3 lg:rounded-[10px] lg:px-3.5 lg:py-0 lg:text-base ${on ? "text-amber lg:bg-amber lg:text-teal-deep" : "text-white/75 hover:text-white lg:hover:bg-white/8"}`}>
            <Icon size={22} weight={on ? "fill" : "regular"} />{label}
            {href === "/leads" && fresh > 0 && <span className={`num absolute right-2 top-1.5 grid h-5 min-w-5 place-items-center rounded-md px-1 text-xs lg:static lg:ml-auto lg:h-6 lg:min-w-6 lg:text-sm ${on ? "bg-amber text-teal-deep lg:bg-teal-deep lg:text-amber" : "bg-amber text-teal-deep"}`}>{fresh}<span className="sr-only"> new</span></span>}
          </Link>
        );
      })}
    </nav>
  );
}
