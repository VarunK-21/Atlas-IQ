import {
  Database,
  FileText,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  UserCircle,
} from "lucide-react";
import { NavLink } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "../../auth/useAuth";
import { cn } from "../../lib/cn";
import { Logo, LogoMark } from "./Logo";

const navItems = [
  { label: "Dashboard", href: "/", icon: LayoutDashboard },
  { label: "Knowledge Bases", href: "/collections", icon: Database },
  { label: "Document Library", href: "/documents", icon: FileText },
  { label: "Chats", href: "/chats", icon: MessageSquare },
  { label: "Profile", href: "/profile", icon: UserCircle },
];

type SidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
};

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const { logout, user } = useAuth();

  function handleLogout() {
    logout();
    toast.success("Logged out");
  }

  return (
    <aside
      className={cn(
        "glass-panel hidden shrink-0 flex-col border-y-0 border-l-0 border-r border-white/8 transition-[width] duration-300 ease-in-out md:flex",
        collapsed ? "w-[4.5rem]" : "w-72",
      )}
    >
      <div
        className={cn(
          "border-b border-white/5",
          collapsed ? "flex flex-col items-center gap-3 px-2 py-4" : "flex items-center justify-between gap-3 p-4",
        )}
      >
        {collapsed ? <LogoMark /> : <Logo />}
        <button
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={cn(
            "rounded-xl border border-white/8 text-primary-muted/70 transition hover:bg-white/[0.06] hover:text-primary",
            collapsed ? "flex h-9 w-9 items-center justify-center" : "p-2",
          )}
          onClick={onToggle}
          type="button"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>
      </div>

      <nav className="custom-scrollbar min-h-0 flex-1 space-y-1 overflow-y-auto p-2">
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              className={({ isActive }) =>
                cn(
                  "group relative flex items-center rounded-xl text-sm font-medium text-primary-muted/70 transition duration-200 hover:bg-white/[0.055] hover:text-primary",
                  collapsed
                    ? "mx-auto h-11 w-11 justify-center"
                    : "gap-3 px-3 py-3",
                  isActive &&
                    "bg-white/[0.08] text-primary shadow-[inset_0_0_0_1px_rgba(123,208,255,0.18)]",
                )
              }
              end={item.href === "/"}
              key={item.href}
              title={collapsed ? item.label : undefined}
              to={item.href}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" />
              {!collapsed ? <span>{item.label}</span> : null}
              {collapsed ? (
                <span className="pointer-events-none absolute left-[calc(100%+0.75rem)] top-1/2 z-50 hidden -translate-y-1/2 whitespace-nowrap rounded-lg border border-white/10 bg-[#111217] px-2.5 py-1.5 text-xs text-primary shadow-xl group-hover:block">
                  {item.label}
                </span>
              ) : null}
            </NavLink>
          );
        })}
      </nav>

      <div className={cn("border-t border-white/5 p-2", collapsed && "px-2")}>
        {!collapsed ? (
          <div className="mb-2 rounded-2xl border border-white/8 bg-white/[0.035] p-3">
            <p className="truncate text-sm font-semibold text-primary">
              {user?.username ?? "AtlasIQ User"}
            </p>
            <p className="truncate text-xs text-primary-muted/55">
              {user?.email ?? "Signed in"}
            </p>
          </div>
        ) : null}
        <button
          className={cn(
            "flex w-full items-center rounded-xl text-sm font-semibold text-primary-muted/70 transition hover:bg-white/[0.055] hover:text-primary",
            collapsed
              ? "mx-auto h-11 w-11 justify-center"
              : "justify-center gap-2 px-3 py-2.5",
          )}
          onClick={handleLogout}
          title={collapsed ? "Logout" : undefined}
          type="button"
        >
          <LogOut className="h-[18px] w-[18px]" />
          {!collapsed ? "Logout" : null}
        </button>
      </div>
    </aside>
  );
}
