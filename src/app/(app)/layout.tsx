import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { StudyTimerProvider } from "@/contexts/study-timer-context";
import { BottomNav } from "@/components/bottom-nav";
import { DesktopSidebar } from "@/components/desktop-sidebar";
import { FloatingTimer } from "@/components/floating-timer";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <StudyTimerProvider>
      <div className="flex min-h-dvh flex-col md:flex-row">
        <DesktopSidebar className="hidden md:flex" />
        <main className="flex-1 overflow-y-auto p-4 pb-24 md:p-6 md:pb-6">
          {children}
        </main>
        <BottomNav className="md:hidden" />
        <FloatingTimer />
      </div>
    </StudyTimerProvider>
  );
}
