import { Menu } from "lucide-react";
import { NavLink } from "react-router-dom";
import { Logo } from "./Logo";

export function MobileNav() {
  return (
    <header className="glass-panel sticky top-0 z-30 flex items-center justify-between rounded-none border-x-0 border-t-0 px-4 py-3 md:hidden">
      <Logo />
      <nav className="flex items-center gap-3">
        <NavLink className="text-sm font-semibold text-primary-muted" to="/chats">
          Chats
        </NavLink>
        <button
          aria-label="Navigation menu"
          className="rounded-xl border border-white/10 p-2 text-primary"
          type="button"
        >
          <Menu className="h-5 w-5" />
        </button>
      </nav>
    </header>
  );
}
