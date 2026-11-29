import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { ChevronDown, ChevronRight, LogOut, Menu, Search, Settings, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Sidebar } from '@/components/common/Sidebar/Sidebar';
import { LogoutModal } from '@/components/common/LogoutModal/LogoutModal';
import { AdminCommandPalette } from '@/components/common/AdminCommandPalette/AdminCommandPalette';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import { Avatar } from '@/components/ui/Avatar/Avatar';
import { useToast } from '@/components/ui/Toast/Toast';
import { useAuthStore } from '@/store/authStore';
import { normalizeUserRole } from '@/lib/authRole';
import { cn } from '@/lib/utils';
import { SETTINGS_PATH, getAdminNav } from './adminNav';
import { useAdminPageMeta } from './useAdminPageMeta';

const CINEMA_TIME_ZONE = 'Asia/Phnom_Penh';

/** Current time in the cinema's time zone, refreshed every 30s. */
function useCinemaClock(locale: string): string {
  const format = useMemo(
    () =>
      new Intl.DateTimeFormat(locale === 'km' ? 'km-KH' : 'en-GB', {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: CINEMA_TIME_ZONE,
      }),
    [locale],
  );
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  return format.format(now);
}

export const DashboardLayout: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logoutAsync, isLoggingOut } = useAuthStore();
  const { t, i18n } = useTranslation();
  const shouldReduceMotion = useReducedMotion();
  const toast = useToast();

  const [profileOpen, setProfileOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const role = normalizeUserRole(user?.role);
  const roleLabel = t(`admin.role.${role}`, role);
  const navSections = useMemo(() => getAdminNav(user?.role), [user?.role]);
  const clock = useCinemaClock(i18n.language);
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

  // Close menus on route change.
  useEffect(() => {
    setProfileOpen(false);
    setSidebarOpen(false);
  }, [location.pathname]);

  // Ctrl/⌘ + K opens quick search from anywhere in the console.
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Profile menu: click outside / Escape closes; focus the first item when it opens.
  useEffect(() => {
    if (!profileOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setProfileOpen(false);
        profileButtonRef.current?.focus();
      }
    };
    const frame = window.requestAnimationFrame(() =>
      menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus(),
    );
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [profileOpen]);

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    const current = items.indexOf(document.activeElement as HTMLElement);
    const last = items.length - 1;
    const next =
      event.key === 'Home' ? 0
      : event.key === 'End' ? last
      : event.key === 'ArrowDown' ? (current >= last ? 0 : current + 1)
      : current <= 0 ? last : current - 1;
    items[next]?.focus();
  };

  // Page title + breadcrumb come from the same nav config as the sidebar and page headers.
  const { title, crumbs } = useAdminPageMeta();

  useEffect(() => {
    document.title = `${title} · Cinematique Admin`;
    return () => {
      document.title = 'Cinematique';
    };
  }, [title]);

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const requestLogout = useCallback(() => {
    setProfileOpen(false);
    setLogoutOpen(true);
  }, []);

  const handleLogout = async () => {
    await logoutAsync();
    setLogoutOpen(false);
    toast.success(t('admin.loggedOut', 'Successfully logged out'));
    navigate('/login');
  };

  const menuItemClass =
    'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-semibold text-[#e2e2e9] transition hover:bg-[#232A3B] hover:text-white focus:bg-[#232A3B] focus:text-white focus:outline-none group';
  const menuIconClass =
    'flex h-7 w-7 items-center justify-center rounded-lg bg-[#121722] transition-colors group-hover:bg-[#E50914]/15 group-focus:bg-[#E50914]/15';

  return (
    <div className="flex h-screen overflow-hidden bg-[#0B0D12] text-[#e2e2e9] selection:bg-[#E50914] selection:text-white">
      <Sidebar isOpen={sidebarOpen} onClose={closeSidebar} onRequestLogout={requestLogout} />

      <div className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-30 flex h-16 shrink-0 items-center justify-between gap-3 border-b border-[#262E40] bg-[#121722]/95 px-4 backdrop-blur-md sm:gap-4 sm:px-6">
          {/* Left: menu + breadcrumb + title */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#262E40] bg-[#1C2230] text-[#A0A7B4] transition-colors hover:bg-[#232A3B] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] lg:hidden"
              aria-label={t('admin.openMenu', 'Open menu')}
              aria-controls="admin-sidebar"
              aria-expanded={sidebarOpen}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              {crumbs.length > 0 && (
                <nav aria-label={t('admin.breadcrumb', 'Breadcrumb')} className="hidden sm:block">
                  <ol className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#64748B]">
                    {crumbs.map((crumb) => (
                      <li key={crumb.label} className="flex min-w-0 items-center gap-1">
                        {crumb.to ? (
                          <Link to={crumb.to} className="truncate transition-colors hover:text-[#e2e2e9]">
                            {crumb.label}
                          </Link>
                        ) : (
                          <span className="truncate">{crumb.label}</span>
                        )}
                        <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
                      </li>
                    ))}
                  </ol>
                </nav>
              )}
              <h2 className="truncate font-heading-display text-base font-extrabold leading-tight tracking-tight text-white sm:text-lg">
                {title}
              </h2>
            </div>
          </div>

          {/* Right: search, clock, language, profile */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              aria-label={t('admin.quickJump', 'Jump to page')}
              aria-keyshortcuts="Control+K Meta+K"
              className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[#262E40] bg-[#1C2230] px-2.5 text-[#A0A7B4] transition-colors hover:bg-[#232A3B] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] md:w-56 lg:w-64"
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden flex-1 truncate text-left text-xs md:inline">
                {t('admin.searchPages', 'Search pages and actions…')}
              </span>
              <kbd className="hidden shrink-0 rounded border border-[#303847] bg-[#121722] px-1.5 py-0.5 text-[10px] font-semibold md:inline">
                {isMac ? '⌘K' : 'Ctrl K'}
              </kbd>
            </button>

            <div
              className="hidden items-center gap-2 rounded-full border border-[#22C55E]/25 bg-[#22C55E]/10 px-3 py-1.5 text-[11px] font-semibold text-[#4ae176] xl:flex"
              title={t('admin.cinemaTime', 'Cinema local time (Phnom Penh, UTC+7)')}
            >
              <span className="h-2 w-2 rounded-full bg-[#4ae176] motion-safe:animate-pulse" aria-hidden="true" />
              <span>{t('admin.liveSystem', 'Live System')}</span>
              <span className="text-[#4ae176]/60" aria-hidden="true">·</span>
              <time className="tabular-nums">{clock}</time>
            </div>

            <LanguageSwitcher variant="compact" />

            {user && (
              <div ref={dropdownRef} className="relative border-l border-[#262E40] pl-2 sm:pl-3">
                <button
                  ref={profileButtonRef}
                  type="button"
                  onClick={() => setProfileOpen((prev) => !prev)}
                  className={cn(
                    'flex shrink-0 cursor-pointer items-center gap-2.5 rounded-xl border border-transparent px-1.5 py-1 transition-all sm:px-2',
                    'hover:border-[#262E40] hover:bg-[#1C2230] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]/50',
                    profileOpen && 'border-[#262E40] bg-[#1C2230]',
                  )}
                  aria-label={t('admin.profileMenu', 'Open profile menu')}
                  aria-haspopup="menu"
                  aria-expanded={profileOpen}
                >
                  <Avatar
                    src={user.avatar}
                    alt=""
                    className="h-8 w-8 shrink-0 rounded-full border-2 border-[#F5B942]/80 shadow-sm"
                  />
                  <div className="hidden flex-col text-left md:flex">
                    <span className="max-w-[120px] truncate text-xs font-bold leading-tight text-white">
                      {user.name ?? user.username}
                    </span>
                    <span className="text-[10px] font-bold uppercase leading-tight tracking-wider text-[#F5B942]">
                      {roleLabel}
                    </span>
                  </div>
                  <ChevronDown
                    aria-hidden="true"
                    className={cn(
                      'hidden h-3.5 w-3.5 shrink-0 text-[#A0A7B4] transition-transform duration-200 sm:block',
                      profileOpen && 'rotate-180 text-white',
                    )}
                  />
                </button>

                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      ref={menuRef}
                      initial={{ opacity: 0, y: shouldReduceMotion ? 0 : -6, scale: shouldReduceMotion ? 1 : 0.96 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -6, scale: shouldReduceMotion ? 1 : 0.96 }}
                      transition={{ duration: 0.15, ease: 'easeOut' }}
                      className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] origin-top-right rounded-2xl border border-[#303847] bg-[#1C2230]/95 p-2 text-white shadow-2xl shadow-black/70 backdrop-blur-xl"
                      role="menu"
                      aria-label={t('admin.profileMenu', 'Open profile menu')}
                      onKeyDown={handleMenuKeyDown}
                    >
                      <div className="mb-1 rounded-xl border border-[#262E40] bg-[#121722]/60 p-3">
                        <div className="flex items-center gap-3">
                          <Avatar src={user.avatar} alt="" className="h-11 w-11 shrink-0 border-2 border-[#E50914]" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-bold leading-snug text-white">
                              {user.name ?? user.username}
                            </p>
                            {user.email && <p className="truncate text-[11px] text-[#A0A7B4]">{user.email}</p>}
                            <span className="mt-1.5 inline-flex items-center gap-1 rounded-md border border-[#E50914]/30 bg-[#E50914]/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#ffb4aa]">
                              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                              {roleLabel}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-0.5 py-1">
                        <Link to={SETTINGS_PATH} role="menuitem" className={menuItemClass}>
                          <span className={menuIconClass}>
                            <Settings className="h-3.5 w-3.5 text-[#A0A7B4] group-hover:text-[#E50914] group-focus:text-[#E50914]" aria-hidden="true" />
                          </span>
                          <span>{t('admin.profileAndSettings', 'Profile & Settings')}</span>
                        </Link>
                        {role === 'ADMIN' && (
                          <Link to="/admin/audit-logs" role="menuitem" className={menuItemClass}>
                            <span className={menuIconClass}>
                              <ShieldCheck className="h-3.5 w-3.5 text-[#A0A7B4] group-hover:text-[#E50914] group-focus:text-[#E50914]" aria-hidden="true" />
                            </span>
                            <span>{t('admin.auditLogs', 'Security & Audit Log')}</span>
                          </Link>
                        )}
                      </div>

                      <div className="my-1 h-px bg-[#262E40]" />

                      <button
                        type="button"
                        onClick={requestLogout}
                        role="menuitem"
                        className="group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-xs font-bold text-rose-400 transition hover:bg-rose-500/10 focus:bg-rose-500/10 focus:outline-none"
                      >
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-500/10 transition-colors group-hover:bg-rose-500/20">
                          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span>{t('admin.signOut', 'Sign out')}</span>
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </header>

        <main className="relative flex-1 overflow-y-auto overflow-x-hidden p-4 sm:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -6 }}
              transition={{ duration: 0.15, ease: 'easeInOut' }}
              className="mx-auto w-full min-w-0 max-w-[1680px]"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <AdminCommandPalette isOpen={paletteOpen} onClose={() => setPaletteOpen(false)} sections={navSections} />

      <LogoutModal
        isOpen={logoutOpen}
        isLoading={isLoggingOut}
        onCancel={() => setLogoutOpen(false)}
        onConfirm={handleLogout}
      />
    </div>
  );
};
