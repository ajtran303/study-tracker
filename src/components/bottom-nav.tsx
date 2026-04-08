"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import {
  Home, BookOpen, Timer, Layers, Menu,
  CalendarDays, BarChart3, Clock, FileText, LogOut,
} from "lucide-react";
import { signOut } from "next-auth/react";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/courses", icon: BookOpen, label: "Courses" },
  { href: "/timer", icon: Timer, label: "Timer" },
  { href: "/flashcards", icon: Layers, label: "Cards" },
];

const moreLinks = [
  { href: "/deadlines", icon: Clock, label: "Deadlines" },
  { href: "/calendar", icon: CalendarDays, label: "Calendar" },
  { href: "/analytics", icon: BarChart3, label: "Analytics" },
  { href: "/docs", icon: FileText, label: "API Docs" },
];

export function BottomNav({ className }: { className?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isMoreActive = moreLinks.some((l) => pathname.startsWith(l.href));

  return (
    <nav
      className={cn("fixed bottom-0 left-0 right-0 z-50 border-t bg-card", className)}
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div className="flex items-center justify-around">
        {tabs.map((tab) => {
          const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          return (
            <Link key={tab.href} href={tab.href}
              className={cn(
                "flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 text-xs transition-colors",
                active ? "text-primary" : "text-muted-foreground"
              )}>
              <tab.icon className="h-5 w-5" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <button className={cn(
              "flex min-h-[56px] flex-1 flex-col items-center justify-center gap-1 text-xs transition-colors",
              isMoreActive ? "text-primary" : "text-muted-foreground"
            )}>
              <Menu className="h-5 w-5" />
              <span>More</span>
            </button>
          </SheetTrigger>
          <SheetContent side="bottom" className="rounded-t-2xl">
            <SheetHeader><SheetTitle>More</SheetTitle></SheetHeader>
            <div className="flex flex-col gap-1 py-4">
              {moreLinks.map((link) => (
                <Link key={link.href} href={link.href} onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors",
                    pathname.startsWith(link.href)
                      ? "bg-accent text-accent-foreground"
                      : "text-muted-foreground hover:bg-accent/50"
                  )}>
                  <link.icon className="h-5 w-5" />
                  {link.label}
                </Link>
              ))}
              <Separator className="my-2" />
              <button
                onClick={() => { setOpen(false); signOut({ callbackUrl: "/login" }); }}
                className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm text-muted-foreground transition-colors hover:bg-accent/50"
              >
                <LogOut className="h-5 w-5" />
                Sign Out
              </button>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </nav>
  );
}
