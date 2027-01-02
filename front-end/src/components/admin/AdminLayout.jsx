import { useEffect, useState } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Boxes,
  Tags,
  Settings,
  Users,
  UserCircle,
  LogOut,
  Menu,
  X,
  ExternalLink,
  BellRing,
} from "lucide-react";
import { useLogout, useMe } from "../../lib/queries.js";
import { useAdminTheme } from "../../lib/theme.js";
import { socket } from "../../lib/realtime.js";
import { ROLES } from "../../lib/constants.js";
import { Spinner } from "../ui/Feedback.jsx";

const NAV = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/admin/orders", label: "Orders", icon: ShoppingCart },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/inventory", label: "Inventory", icon: Boxes },
  { to: "/admin/categories", label: "Categories", icon: Tags },
  { to: "/admin/settings", label: "Settings", icon: Settings },
  { to: "/admin/users", label: "Users", icon: Users, ownerOnly: true },
  { to: "/admin/account", label: "My account", icon: UserCircle },
];

// Sa mobile: ang apat na pinakamadalas gamitin, nasa ibaba ng screen
const MOBILE_TABS = NAV.slice(0, 4);

// Brown ang sidebar sa light at dark mode, kaya puti ang text dito
const linkClass = ({ isActive }) =>
  `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive ? "bg-cream text-brand-800" : "text-white/85 hover:bg-white/10 hover:text-white"
  }`;

const SideNav = ({ user, onLogout, loggingOut }) => (
  <div className="flex h-full flex-col">
    <div className="px-5 py-5">
      <Link to="/admin" className="text-lg font-extrabold tracking-wide">
        TEVENI GO
      </Link>
      <p className="text-xs text-white/70">Admin</p>
    </div>
    <nav className="flex-1 space-y-1 overflow-y-auto px-3" aria-label="Admin">
      {NAV.filter((n) => !n.ownerOnly || user.role === ROLES.OWNER).map(
        ({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={linkClass}>
            <Icon className="size-4" aria-hidden /> {label}
          </NavLink>
        ),
      )}
      <a href="/" target="_blank" rel="noreferrer" className={linkClass({ isActive: false })}>
        <ExternalLink className="size-4" aria-hidden /> View shop
      </a>
    </nav>
    <div className="border-t border-white/15 p-4">
      <p className="truncate text-sm font-semibold">{user.name}</p>
      <p className="text-xs text-white/70 capitalize">{user.role}</p>
      <button
        type="button"
        onClick={onLogout}
        disabled={loggingOut}
        className="mt-3 inline-flex items-center gap-2 text-sm font-medium text-white/90 hover:text-white hover:underline"
      >
        <LogOut className="size-4" /> Log out
      </button>
    </div>
  </div>
);

export const AdminLayout = () => {
  const { data: user, isLoading } = useMe();
  const logout = useLogout();
  const { isDark, toggle: toggleTheme } = useAdminTheme();
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [lastPath, setLastPath] = useState(location.pathname);
  const [newOrder, setNewOrder] = useState(false);

  // Abiso kapag may bagong order (galing sa Socket.IO), nang hindi nagre-refresh
  useEffect(() => {
    let timer;
    const onNewOrder = () => {
      setNewOrder(true);
      clearTimeout(timer);
      timer = setTimeout(() => setNewOrder(false), 10_000);
    };
    socket.on("orders:new", onNewOrder);
    return () => {
      socket.off("orders:new", onNewOrder);
      clearTimeout(timer);
    };
  }, []);

  // Isara ang drawer kapag lumipat ng page
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setDrawerOpen(false);
  }

  if (isLoading) return <Spinner label="Checking your session…" className="min-h-dvh" />;
  if (!user) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;

  const navProps = {
    user,
    onLogout: () => logout.mutate(),
    loggingOut: logout.isPending,
  };

  return (
    // Ang .admin-dark ang nagpapalit ng mga kulay (tingnan ang index.css)
    <div
      className={`min-h-dvh bg-neutral-50 text-neutral-900 lg:grid lg:grid-cols-[240px_1fr] ${isDark ? "admin-dark" : ""}`}
    >
      <aside className="bg-brand-700 sticky top-0 hidden h-dvh text-white lg:block">
        <SideNav {...navProps} />
      </aside>

      {/* Mobile: top bar + drawer */}
      <header className="bg-surface sticky top-0 z-30 flex h-14 items-center justify-between border-b border-neutral-200 px-4 lg:hidden">
        <Link to="/admin" className="font-extrabold tracking-wide">
          TEVENI GO
        </Link>
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="rounded-lg p-2"
          aria-label="Open menu"
        >
          <Menu className="size-5" />
        </button>
      </header>
      {drawerOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/40"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close menu"
          />
          <div className="bg-brand-700 absolute inset-y-0 right-0 w-72 text-white shadow-xl">
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              className="absolute top-3 right-3 rounded-lg p-2"
              aria-label="Close menu"
            >
              <X className="size-5" />
            </button>
            <SideNav {...navProps} />
          </div>
        </div>
      )}

      <main className="min-w-0 px-4 pt-6 pb-24 sm:px-6 lg:px-8 lg:pb-10">
        {/* Ipinapasa ang theme para magamit ng Settings page */}
        <Outlet context={{ user, isDark, toggleTheme }} />
      </main>

      {newOrder && (
        <div
          role="status"
          className="fixed right-4 bottom-20 z-50 flex items-center gap-3 rounded-xl bg-neutral-900 px-4 py-3 text-sm text-neutral-50 shadow-lg lg:bottom-6"
        >
          <BellRing className="size-5 text-amber-300" aria-hidden />
          <span className="font-semibold">New order received!</span>
          <Link
            to="/admin/orders?status=pending"
            onClick={() => setNewOrder(false)}
            className="rounded-md bg-white/15 px-2.5 py-1 font-semibold hover:bg-white/25"
          >
            View
          </Link>
          <button
            type="button"
            onClick={() => setNewOrder(false)}
            className="rounded-md p-1 hover:bg-white/10"
            aria-label="Dismiss"
          >
            <X className="size-4" />
          </button>
        </div>
      )}

      <nav
        className="bg-surface fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-neutral-200 pb-[env(safe-area-inset-bottom)] lg:hidden"
        aria-label="Quick"
      >
        {MOBILE_TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${isActive ? "text-brand-ink" : "text-neutral-500"}`
            }
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
};
