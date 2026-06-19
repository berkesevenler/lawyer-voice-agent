"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { APP } from "@/lib/kanzlei";

const mainLinks = [
  { href: "/uebersicht", label: "Übersicht", icon: "overview" },
  { href: "/anrufprotokolle", label: "Anrufprotokolle", icon: "calls" },
  { href: "/termine", label: "Termine", icon: "calendar", optional: true },
  { href: "/test-call", label: "Agent testen", icon: "mic" },
  { href: "/roi", label: "ROI Kalkulation", icon: "chart" },
  { href: "/settings", label: "Einstellungen", icon: "settings" },
] as const;

const footerLinks = [{ href: "/datenschutz", label: "Datenschutz", icon: "shield" }] as const;

function NavIcon({ name, active }: { name: string; active: boolean }) {
  const cls = `h-4 w-4 shrink-0 ${active ? "text-white" : "text-gray-400"}`;
  switch (name) {
    case "overview":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
        </svg>
      );
    case "calls":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
        </svg>
      );
    case "calendar":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
        </svg>
      );
    case "mic":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 18.75a6 6 0 006-6v-1.5m-6 7.5a6 6 0 01-6-6v-1.5m6 7.5v3.75m-3.75 0h7.5M12 15.75a3 3 0 01-3-3V4.5a3 3 0 116 0v8.25a3 3 0 01-3 3z" />
        </svg>
      );
    case "chart":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
        </svg>
      );
    case "settings":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        </svg>
      );
    case "shield":
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
        </svg>
      );
    default:
      return null;
  }
}

function NavLink({
  href,
  label,
  icon,
  active,
  optional,
}: {
  href: string;
  label: string;
  icon: string;
  active: boolean;
  optional?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors ${
        active
          ? "bg-gray-900 text-white"
          : optional
            ? "text-gray-500 opacity-75 blur-[0.15px] hover:bg-gray-50 hover:text-gray-900 hover:opacity-100 hover:blur-0"
            : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
      }`}
    >
      <NavIcon name={icon} active={active} />
      <span className="min-w-0 flex-1">{label}</span>
      {optional ? (
        <span
          className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
            active ? "bg-white/15 text-white" : "bg-blue-50 text-blue-700"
          }`}
        >
          optional
        </span>
      ) : null}
    </Link>
  );
}

export function StaffNav() {
  const pathname = usePathname();

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-gray-100 bg-white lg:flex">
        <div className="flex items-center gap-3 px-6 py-6">
          <Image src="/logo.png" alt="" width={34} height={34} className="h-8 w-8 object-contain" />
          <span className="text-sm font-semibold text-gray-900">{APP.name}</span>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3">
          {mainLinks.map((l) => (
            <NavLink
              key={l.href}
              href={l.href}
              label={l.label}
              icon={l.icon}
              optional={"optional" in l ? l.optional : false}
              active={pathname === l.href || pathname.startsWith(`${l.href}/`)}
            />
          ))}
        </nav>

        <div className="border-t border-gray-100 p-3">
          {footerLinks.map((l) => (
            <NavLink key={l.href} href={l.href} label={l.label} icon={l.icon} active={pathname === l.href} />
          ))}
        </div>
      </aside>

      <header className="sticky top-0 z-40 border-b border-gray-100 bg-white lg:hidden">
        <div className="flex items-center gap-2.5 px-4 py-3">
          <Image src="/logo.png" alt="" width={28} height={28} className="h-7 w-7 object-contain" />
          <span className="text-sm font-semibold text-gray-900">{APP.name}</span>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2.5">
          {[...mainLinks, ...footerLinks].map((l) => {
            const active = pathname === l.href || pathname.startsWith(`${l.href}/`);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium ${
                  active
                    ? "bg-gray-900 text-white"
                    : "optional" in l && l.optional
                      ? "text-gray-500 opacity-75 blur-[0.15px] hover:bg-gray-50 hover:opacity-100 hover:blur-0"
                      : "text-gray-600 hover:bg-gray-50"
                }`}
              >
                <NavIcon name={l.icon} active={active} />
                {l.label}
                {"optional" in l && l.optional ? (
                  <span className={`rounded-full px-1 py-0.5 text-[9px] ${active ? "bg-white/15" : "bg-blue-50 text-blue-700"}`}>
                    optional
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>
      </header>
    </>
  );
}
