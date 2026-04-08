"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import {
  Home, BookOpen, Timer, Layers, Clock,
  CalendarDays, BarChart3, FileText, GraduationCap, LogOut,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const mainLinks = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/courses", icon: BookOpen, label: "Courses" },
  { href: "/timer", icon: Timer, label: "Timer" },
  { href: "/flashcards", icon: Layers, label: "Flashcards" },
];

const secondaryLinks = [
  { href: "/deadlines", icon: Clock, label: "Deadlines" },
  { href: "/calendar", icon: CalendarDays, label: "Calendar" },
  { href: "/analytics", icon: BarChart3, label: "Analytics" },
];

const utilLinks = [{ href: "/docs", icon: FileText, label: "API Docs" }];

export function DesktopSidebar({ className }: { className?: string }) {
  const pathname = usePathname();

  function NavLink({ href, icon: Icon, label }: { href: string; icon: React.ComponentType<{ className?: string }>; label: string }) {
    const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
    return (
      <Link href={href} className={cn(
        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors",
        active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-accent/50 hover:text-accent-foreground"
      )}>
        <Icon className="h-4 w-4" />
        {label}
      </Link>
    );
  }

  return (
    <aside className={cn("w-56 flex-col border-r bg-card p-4", className)}>
      <div className="mb-4 flex items-center gap-2 px-3 py-2">
        <GraduationCap className="h-5 w-5 text-primary" />
        <span className="font-semibold">Study Tracker</span>
      </div>
      <nav className="flex flex-1 flex-col gap-1">
        {mainLinks.map((link) => <NavLink key={link.href} {...link} />)}
        <Separator className="my-3" />
        {secondaryLinks.map((link) => <NavLink key={link.href} {...link} />)}
        <Separator className="my-3" />
        {utilLinks.map((link) => <NavLink key={link.href} {...link} />)}
      </nav>
      <Separator className="my-3" />
      <button
        onClick={() => signOut({ callbackUrl: "/login" })}
        className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-accent/50 hover:text-accent-foreground"
      >
        <LogOut className="h-4 w-4" />
        Sign Out
      </button>
    </aside>
  );
}
