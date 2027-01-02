import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from "react-router";
import { Menu, Search, ShoppingBasket, X } from "lucide-react";
import { useCart } from "../../lib/cart.jsx";
import { useSettings } from "../../lib/queries.js";

const NAV = [
  { to: "/", label: "Home", end: true },
  { to: "/shop", label: "Shop" },
  { to: "/#story", label: "Our Story" },
  { to: "/#contact", label: "Contact" },
  { to: "/track", label: "Track order" },
];

export const Logo = ({ className = "" }) => (
  <Link to="/" className={`text-xl font-extrabold tracking-wide ${className}`}>
    TEVENI GO
  </Link>
);

const navClass = ({ isActive }) =>
  `text-sm transition-colors hover:text-brand-700 ${
    isActive
      ? "font-semibold text-brand-700 underline decoration-2 underline-offset-8"
      : "text-neutral-800"
  }`;

const Header = () => {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  const [lastUrl, setLastUrl] = useState(location.pathname + location.hash);

  // Isara ang mobile menu kapag lumipat ng page (habang nagre-render, hindi sa effect)
  if (lastUrl !== location.pathname + location.hash) {
    setLastUrl(location.pathname + location.hash);
    setOpen(false);
  }

  return (
    <header className="bg-cream/95 sticky top-0 z-30 border-b border-neutral-200 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={item.to.includes("#") ? () => navClass({}) : navClass}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/shop"
            className="bg-brand-700 hover:bg-brand-800 hidden h-10 items-center gap-2 rounded-lg px-4 text-sm font-semibold text-white sm:inline-flex"
          >
            <Search className="size-4" aria-hidden /> Search
          </Link>
          <Link
            to="/cart"
            // Glass na basket: malabong background (backdrop-blur) at manipis na puting gilid
            className="text-brand-800 relative inline-flex size-11 items-center justify-center rounded-full border border-white/80 bg-linear-to-br from-white/80 to-white/30 shadow-[0_4px_18px_rgba(110,53,17,0.18)] backdrop-blur-md transition hover:scale-105 hover:from-white hover:to-white/50"
            aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}
          >
            <ShoppingBasket className="size-5" aria-hidden />
            {count > 0 && (
              <span
                key={count} // bagong key bawat pagbabago, kaya umuulit ang animation
                className="bg-brand-700 ring-cream absolute -top-1 -right-1 flex h-5 min-w-5 animate-[pop_0.3s_ease-out] items-center justify-center rounded-full px-1 text-[11px] leading-none font-bold text-white ring-2"
                aria-hidden
              >
                {count > 99 ? "99+" : count}
              </span>
            )}
          </Link>
          <button
            type="button"
            className="rounded-lg p-2 md:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-label="Menu"
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>

      {open && (
        <nav className="bg-cream border-t border-neutral-200 md:hidden" aria-label="Mobile">
          <div className="container-page flex flex-col py-2">
            {NAV.map((item) => (
              <Link key={item.to} to={item.to} className="py-3 text-base font-medium">
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
};

const Footer = () => (
  <footer className="bg-brand-700 mt-20 text-white">
    <div className="container-page py-10">
      <p className="text-2xl font-extrabold tracking-wide">TEVENI GO</p>
      <p className="mt-2 font-semibold">Making Life a Little Sweeter.</p>
      <p className="mt-1 text-sm text-white/85">
        Discover chocolates for every craving, celebration, and special moment.
      </p>
      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/85">
        <Link to="/shop" className="hover:text-white">
          Shop
        </Link>
        <Link to="/track" className="hover:text-white">
          Track your order
        </Link>
        <Link to="/#contact" className="hover:text-white">
          Contact
        </Link>
      </div>
      <hr className="my-6 border-white/70" />
      <p className="text-sm text-white/85">
        © {new Date().getFullYear()} Teveni Go. All rights reserved.
      </p>
    </div>
  </footer>
);

const Announcement = () => {
  const { data } = useSettings();
  if (!data?.announcement) return null;
  return (
    <div className="bg-brand-900 px-4 py-2 text-center text-xs font-medium text-white sm:text-sm">
      {data.announcement}
    </div>
  );
};

// Pumunta sa #story o #contact kapag may hash ang URL
const HashScroller = () => {
  const { hash, pathname } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const timer = setTimeout(() => {
      document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "smooth" });
    }, 50);
    return () => clearTimeout(timer);
  }, [hash, pathname]);
  return null;
};

export const StoreLayout = () => (
  <div className="flex min-h-dvh flex-col">
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
    >
      Skip to content
    </a>
    <Announcement />
    <Header />
    <main id="main" className="flex-1">
      <Outlet />
    </main>
    <Footer />
    <ScrollRestoration />
    <HashScroller />
  </div>
);
