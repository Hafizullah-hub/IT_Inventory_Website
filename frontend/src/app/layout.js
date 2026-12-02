'use client';

import './globals.css';
import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { label: 'Dashboard', href: '/', icon: 'dashboard' },
  { label: 'Add New Asset', href: '/assets/new', icon: 'add' },
  { label: 'Settings', href: '/settings', icon: 'settings' },
];

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm shadow-blue-900/20">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8">
          <rect x="3.5" y="4" width="17" height="12" rx="2" />
          <path d="M8 20h8M12 16v4M7 8h4M7 11h7" strokeLinecap="round" />
        </svg>
      </span>
      <span>
        <span className="block text-sm font-extrabold tracking-tight text-slate-900 dark:text-white">
          IT Inventory
        </span>
        <span className="mt-0.5 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
          Asset management
        </span>
      </span>
    </div>
  );
}

function NavIcon({ name }) {
  if (name === 'dashboard') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.7">
        <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
        <rect x="13.5" y="3.5" width="7" height="4" rx="1.5" />
        <rect x="13.5" y="10.5" width="7" height="10" rx="1.5" />
        <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
      </svg>
    );
  }
  if (name === 'add') {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.8">
        <path d="M12 5v14M5 12h14" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="1.7">
      <circle cx="12" cy="12" r="3" />
      <path d="m19.4 15 .1.1 1.1.9-1.1 1.9-1.4-.5a7.8 7.8 0 0 1-1.5.9l-.2 1.5h-2.2l-.3-1.5a7.8 7.8 0 0 1-1.5-.9l-1.4.5-1.1-1.9 1.1-.9a7 7 0 0 1 0-1.8l-1.1-.9 1.1-1.9 1.4.5a7.8 7.8 0 0 1 1.5-.9l.3-1.5h2.2l.2 1.5a7.8 7.8 0 0 1 1.5.9l1.4-.5 1.1 1.9-1.1.9a7 7 0 0 1 0 1.8Z" transform="translate(-1 -1)" />
    </svg>
  );
}

function NavigationItems({ onNavigate }) {
  const pathname = usePathname() || '/';
  const isNavItemActive = (href) => {
    if (href === '/') {
      return pathname === '/' || (pathname.startsWith('/assets/') && pathname !== '/assets/new');
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return navItems.map((item) => {
    const active = isNavItemActive(item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        data-active={active ? 'true' : 'false'}
        aria-current={active ? 'page' : undefined}
        className={`group flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors duration-150 ${
          active
            ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-100 dark:bg-blue-950/60 dark:text-blue-300 dark:ring-blue-900'
            : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white'
        }`}
      >
        <span className={`transition-transform duration-150 group-hover:scale-105 ${active ? 'text-blue-600 dark:text-blue-300' : 'text-slate-400 dark:text-slate-500'}`}>
          <NavIcon name={item.icon} />
        </span>
        {item.label}
      </Link>
    );
  });
}

function NavigationItemsFallback() {
  return navItems.map((item) => (
    <Link key={item.href} href={item.href} className="rounded-xl px-3.5 py-3 text-sm font-semibold text-slate-600 dark:text-slate-300">
      {item.label}
    </Link>
  ));
}

function SidebarNav() {
  return (
    <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3 py-5">
      <Suspense fallback={<NavigationItemsFallback />}>
        <NavigationItems />
      </Suspense>
    </nav>
  );
}

function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open]);

  return (
    <>
      <button
        ref={menuButtonRef}
        type="button"
        aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={open}
        aria-controls="mobile-navigation"
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 lg:hidden"
      >
        {open ? (
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2">
            <path d="m6 6 12 12M18 6 6 18" strokeLinecap="round" />
          </svg>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" className="h-5 w-5" stroke="currentColor" strokeWidth="2">
            <path d="M4 7h16M4 12h16M4 17h16" strokeLinecap="round" />
          </svg>
        )}
      </button>
      {open && (
        <div className="mobile-scrim fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-[2px] lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setOpen(false)}
            className="absolute inset-0 h-full w-full cursor-default"
          />
          <aside
            id="mobile-navigation"
            className="mobile-drawer relative flex h-full w-[min(18rem,85vw)] flex-col border-r border-slate-200 bg-white text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-950 dark:text-white"
          >
            <div className="border-b border-slate-200 px-5 py-5 dark:border-slate-800">
              <Brand />
            </div>
            <nav aria-label="Main navigation" className="flex-1 space-y-1 px-3 py-5">
              <Suspense fallback={<NavigationItemsFallback />}>
                <NavigationItems onNavigate={() => setOpen(false)} />
              </Suspense>
            </nav>
            <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-500" />
              Inventory workspace
            </div>
          </aside>
        </div>
      )}
    </>
  );
}

function HeaderActions() {
  const pathname = usePathname() || '/';

  if (pathname === '/assets/new') return null;

  return (
    <Link
      href="/assets/new"
      className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm shadow-blue-900/15 transition hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-md active:translate-y-0"
    >
      <span aria-hidden="true" className="text-lg leading-none">+</span>
      <span className="hidden sm:inline">New asset</span>
      <span className="sm:hidden">Add asset</span>
    </Link>
  );
}

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <title>IT Inventory Portal</title>
        <meta name="description" content="Enterprise Hardware & Software Asset Management" />
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                if (localStorage.getItem('theme') === 'dark') {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
                const savedPrefs = JSON.parse(localStorage.getItem('it_inventory_prefs') || '{}');
                const fontSizes = { small: 14, medium: 16, large: 18 };
                document.documentElement.style.fontSize =
                  (fontSizes[savedPrefs.fontSize] || 16) + 'px';
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body className="bg-slate-50 text-slate-900 antialiased dark:bg-slate-900 dark:text-slate-100 transition-colors duration-200">
        <div className="flex min-h-screen">
          <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-950 dark:text-white lg:flex">
            <div className="border-b border-slate-200 px-5 py-5 dark:border-slate-800">
              <Brand />
            </div>
            <SidebarNav />
            <div className="border-t border-slate-200 px-5 py-4 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <span className="mr-2 inline-block h-2 w-2 rounded-full bg-emerald-500" />
              Inventory workspace
              <p className="mt-2 text-[10px] text-slate-400 dark:text-slate-500">v2.0 Web Migration</p>
            </div>
          </aside>

          <div className="flex min-w-0 flex-1 flex-col bg-slate-50 dark:bg-slate-900">
            <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90 sm:px-6 lg:px-8">
              <div className="flex min-w-0 items-center gap-3">
                <Suspense fallback={null}>
                  <MobileNavigation />
                </Suspense>
                <span className="truncate text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Enterprise Asset Portal
                </span>
              </div>
              <div className="ml-3 flex shrink-0 items-center">
                <Suspense fallback={null}>
                  <HeaderActions />
                </Suspense>
              </div>
            </header>

            <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
