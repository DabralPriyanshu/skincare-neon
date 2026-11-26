"use client";

import { useCart } from "@payloadcms/plugin-ecommerce/client/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { useI18n } from "@/i18n/client";
import { fmt, plural } from "@/i18n/format";
import { bagCount, bagLines } from "@/lib/cart";
import { BRAND } from "@/lib/brand";
import { useAuth } from "@/providers/Auth";
import { useBagUI } from "@/providers/BagUI";
import { useWishlist } from "@/providers/Wishlist";

import { BagIcon, CloseIcon, HeartIcon, MenuIcon, SearchIcon, UserIcon } from "./Icons";
import { LanguageSelect, LanguageSwitch } from "./LanguageSelect";

type NavItem = { label: string; href: string };

function NavLinks({ items, pathname }: { items: NavItem[]; pathname: string }) {
  return (
    <ul role="list">
      {items.map((item) => (
        <li key={item.href}>
          <Link href={item.href} aria-current={pathname === item.href ? "page" : undefined}>
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * Desktop: Home · Shop · Brands and the language pills on the left, the logo in the middle,
 * Guide · About · Contact and the icons on the right. Phones: menu button, logo, icons.
 */
export function Header() {
  const { locale, t } = useI18n();
  const LEFT: NavItem[] = [
    { label: t.site.home, href: "/" },
    { label: t.site.shop, href: "/shop" },
    { label: t.site.brands, href: "/brands" },
  ];
  const RIGHT: NavItem[] = [
    { label: t.site.guide, href: "/guide" },
    { label: t.site.about, href: "/about" },
    { label: t.site.contact, href: "/contact" },
  ];
  const MOBILE: NavItem[] = [...LEFT, ...RIGHT, { label: t.wishlist.title, href: "/wishlist" }, { label: t.header.myOrders, href: "/orders" }];

  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const overlay = pathname === "/";
  const { cart } = useCart();
  const { user } = useAuth();
  const { setOpen: setBagOpen, bump } = useBagUI();
  const count = bagCount(bagLines(cart));
  const liked = useWishlist().ids.length;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the mobile menu whenever the route changes.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="header" data-overlay={overlay} data-solid={!overlay || scrolled || open}>
      <div className="header__inner">
        <button
          type="button"
          className="icon-btn header__menu"
          aria-expanded={open}
          aria-controls="site-nav"
          aria-label={open ? t.header.closeMenu : t.header.openMenu}
          onClick={() => setOpen((o) => !o)}
        >
          {open ? <CloseIcon /> : <MenuIcon />}
        </button>

        <div className="header__left">
          <nav className="nav-desk" aria-label={t.header.mainMenu}>
            <NavLinks items={LEFT} pathname={pathname} />
          </nav>
          <LanguageSwitch />
        </div>

        <Link className="logo" href="/" aria-label={fmt(t.header.home, { brand: BRAND })}>
          <Image className="logo__img" src="/images/zkb/logo.webp" alt="" width={160} height={160} priority />
        </Link>

        <div className="header__tools">
          <nav className="nav-desk" aria-label={t.header.mainMenu}>
            <NavLinks items={RIGHT} pathname={pathname} />
          </nav>
          <span className="header__lang-mobile">
            <LanguageSelect />
          </span>
          <Link className="icon-btn" href="/shop?focus=search" aria-label={t.header.search}>
            <SearchIcon />
          </Link>
          <Link className="icon-btn header__wish" href="/wishlist" aria-label={plural(locale, liked, t.wishlist.headerLabel)}>
            <HeartIcon />
            {liked > 0 && (
              <span className="bag__count" aria-hidden="true">
                {liked}
              </span>
            )}
          </Link>
          <Link className="icon-btn header__account" href={user ? "/account" : "/login"} aria-label={user ? t.header.account : t.header.login}>
            <UserIcon />
          </Link>
          <button
            type="button"
            className="icon-btn bag"
            onClick={() => setBagOpen(true)}
            aria-label={plural(locale, count, t.header.bag)}
          >
            <span className="bag__icon" data-bump={bump > 0} key={`bag-${bump}`}>
              <BagIcon />
            </span>
            {count > 0 && (
              <span className="bag__count" aria-hidden="true" key={count}>
                {count}
              </span>
            )}
          </button>
        </div>

        <nav id="site-nav" className="nav" data-open={open} aria-label={t.header.mainMenu}>
          <NavLinks items={MOBILE} pathname={pathname} />
        </nav>
      </div>
    </header>
  );
}
