import { Outlet, useLocation } from "react-router-dom";
import { useSidebarCollapsed } from "../../hooks/useSidebarCollapsed";
import { cn } from "../../lib/cn";
import { MobileNav } from "./MobileNav";
import { Sidebar } from "./Sidebar";

export function AppShell() {
  const { collapsed, toggleCollapsed } = useSidebarCollapsed();
  const location = useLocation();
  const isImmersive =
    location.pathname.startsWith("/chats") ||
    /\/documents\/\d+\/view/.test(location.pathname);

  return (
    <div className="flex h-dvh overflow-hidden text-primary-muted">
      <Sidebar collapsed={collapsed} onToggle={toggleCollapsed} />
      <MobileNav />
      <main
        className={cn(
          "flex min-h-0 min-w-0 flex-1 flex-col",
          !isImmersive && "overflow-y-auto px-4 py-5 md:px-8 md:py-8 xl:px-12",
        )}
      >
        {isImmersive ? (
          <Outlet />
        ) : (
          <div className="mx-auto w-full max-w-[1440px]">
            <Outlet />
          </div>
        )}
      </main>
    </div>
  );
}
