import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  Crown,
  Gift,
  Home,
  LogOut,
  MapPin,
  Menu,
  Search,
  Shield,
  ShoppingBag,
  Ticket,
  User as UserIcon,
  LoaderCircle,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useAuthStore } from '@/store/authStore';
import { useCinemaStore } from '@/store/cinemaStore';
import { useSettingsStore, type AppLanguage } from '@/store/settingsStore';
import { canAccessAdmin } from '@/lib/authRole';
import { cn } from '@/lib/utils';
import { SearchAutocomplete } from './SearchAutocomplete';
import { LogoutModal } from '@/components/common/LogoutModal/LogoutModal';
import { NotificationModal } from '@/components/common/NotificationModal/NotificationModal';
import { Avatar } from '@/components/ui/Avatar/Avatar';
import { CinematiqueLogo } from '@/components/common/CinematiqueLogo';
import { PageContainer } from '@/components/layout/PageContainer';
import type { User } from '@/types/auth';
import { useTranslation } from '@/i18n';
import { LanguageSwitcher } from '@/components/common/LanguageSwitcher';
import './Navbar.css';

const LANGUAGE_OPTIONS: { value: AppLanguage; label: string; shortLabel: string; flag: string }[] = [
  { value: 'en', label: 'English', shortLabel: 'EN', flag: '🇬🇧' },
  { value: 'km', label: 'ភាសាខ្មែរ', shortLabel: 'KH', flag: '🇰🇭' },
];

interface CinemaSelectorProps {
  onSelect: () => void;
  mobile?: boolean;
}

const dropdownPanelClass =
  'absolute z-50 mt-2 origin-top rounded-2xl border border-[#303847] bg-[#1e1f25]/95 backdrop-blur-xl p-2 text-[#e2e2e9] shadow-2xl';

interface UserMenuProps {
  user: User;
}

const UserMenu: React.FC<UserMenuProps> = ({ user }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { logoutAsync, isLoggingOut } = useAuthStore();
  const [open, setOpen] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const canViewAdminPanel = canAccessAdmin(user.role);

  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);

  const go = (path: string) => {
    setOpen(false);
    navigate(path);
  };

  const handleLogout = async () => {
    await logoutAsync();
    setLogoutOpen(false);
    setOpen(false);
    navigate('/login');
  };

  return (
    <>
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-[#303847] bg-[#1a1b21] py-1 pl-1 pr-3 text-xs font-semibold text-[#e2e2e9] transition-colors hover:border-[#f9bc45]/50 hover:bg-[#282a2f]"
        >
          <div className="relative h-7 w-7 shrink-0">
            <Avatar
              src={user.avatar}
              alt={user.name || user.username}
              className="h-7 w-7 shrink-0 rounded-full ring-2 ring-[#f9bc45]/60 shadow-[0_0_12px_rgba(245,185,66,0.3)]"
            />
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#0c0e13] bg-[#f9bc45]" />
          </div>
          <div className="hidden shrink-0 text-left sm:flex sm:flex-col">
            <span className="max-w-[96px] truncate text-[11px] font-semibold leading-tight text-[#e2e2e9]">
              {user.name || user.username}
            </span>
            <span className="text-[9px] font-bold uppercase leading-none tracking-wider text-[#f9bc45]">
              {user.role || 'Patron'}
            </span>
          </div>
          <ChevronDown className={cn('h-3.5 w-3.5 shrink-0 text-[#94a3b8] transition-transform', open && 'rotate-180')} />
        </button>

        <AnimatePresence>
          {open && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.15 }}
                className={cn(dropdownPanelClass, 'right-0 top-full w-60')}
              >
                <div className="mb-1 flex items-center gap-2.5 border-b border-white/10 px-3 py-2.5">
                  <Avatar src={user.avatar} alt={user.name || user.username} className="h-9 w-9 border border-[var(--primary)]" />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-white">{user.name || user.username}</p>
                    <p className="truncate text-[10px] text-white/50">{user.email}</p>
                    <span className="mt-0.5 inline-block rounded bg-[var(--primary)]/20 px-2 py-0.5 text-[9px] font-black uppercase text-[var(--primary)]">
                      {user.role}
                    </span>
                  </div>
                </div>

                {canViewAdminPanel && (
                  <button
                    type="button"
                    onClick={() => go('/admin/dashboard')}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold text-white hover:bg-white/5"
                  >
                    <Shield className="h-4 w-4 text-[var(--primary)]" />
                    {t.nav.adminPanel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => go('/settings')}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-white/80 hover:bg-white/5 hover:text-white"
                >
                  <UserIcon className="h-4 w-4 text-white/50" />
                  Profile & Settings
                </button>
                <button
                  type="button"
                  onClick={() => go('/history')}
                  className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-white/80 hover:bg-white/5 hover:text-white"
                >
                  <Ticket className="h-4 w-4 text-amber-400" />
                  My Tickets
                </button>

                <div className="my-1 border-t border-white/10 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      setLogoutOpen(true);
                    }}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-medium text-rose-400 transition hover:bg-rose-500/10"
                  >
                    <LogOut className="h-4 w-4" />
                    {t.nav.logout}
                  </button>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      <LogoutModal
        isOpen={logoutOpen}
        isLoading={isLoggingOut}
        onCancel={() => setLogoutOpen(false)}
        onConfirm={handleLogout}
      />
    </>
  );
};

const CinemaSelector: React.FC<CinemaSelectorProps> = ({ onSelect, mobile = false }) => {
  const { t } = useTranslation();
  const { cinemas, selectedCinemaId, loading, error, fetchCinemas, selectCinema } = useCinemaStore();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => { void fetchCinemas(); }, [fetchCinemas]);

  const selectedCinema = cinemas.find((cinema) => cinema.id === selectedCinemaId);
  const filteredCinemas = cinemas.filter((cinema) => {
    const value = `${cinema.name} ${cinema.city ?? ''}`.toLowerCase();
    return value.includes(query.trim().toLowerCase());
  });

  const handleSelect = (cinemaId: string) => {
    selectCinema(cinemaId);
    setOpen(false);
    setQuery('');
    onSelect();
  };

  return (
    <div className={cn('cinema-nav-picker', mobile && 'cinema-nav-picker--mobile')}>
      <div className="relative">
        <button
          type="button"
          className="cinema-nav-picker-control w-full text-left"
          aria-label={t.cinemas.chooseCinema}
          aria-haspopup="listbox"
          aria-expanded={open}
          disabled={loading && cinemas.length === 0}
          onClick={() => setOpen((value) => !value)}
          onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}
        >
          {loading && cinemas.length === 0 ? (
            <LoaderCircle className="h-3.5 w-3.5 shrink-0 text-[var(--primary)] animate-spin" aria-hidden="true" />
          ) : (
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--primary)]" aria-hidden="true" />
          )}
          <span className="min-w-0 flex-1 truncate">
            {loading && cinemas.length === 0 ? t.common.loading : selectedCinema?.name ?? t.nav.allCinemas}
          </span>
          <ChevronDown className={cn('h-3 w-3 shrink-0 text-white/50 transition-transform', open && 'rotate-180')} aria-hidden="true" />
        </button>

        {open && (
          <>
            <button type="button" className="fixed inset-0 z-40 cursor-default" aria-label="Close cinema selector" onClick={() => setOpen(false)} />
            <div className="cinema-nav-picker-menu" role="listbox" aria-label="Cinema locations">
              {cinemas.length > 8 && (
                <label className="cinema-nav-picker-search">
                  <Search className="h-3.5 w-3.5 text-white/40" aria-hidden="true" />
                  <span className="sr-only">Search cinemas</span>
                  <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search cinemas" autoFocus />
                </label>
              )}
              <button type="button" role="option" aria-selected={selectedCinemaId === 'ALL'} className={cn('cinema-nav-picker-option', selectedCinemaId === 'ALL' && 'cinema-nav-picker-option-selected')} onClick={() => handleSelect('ALL')}>
                <MapPin className="h-4 w-4" aria-hidden="true" />
                <span>{t.nav.allCinemas}</span>
              </button>
              {filteredCinemas.map((cinema) => (
                <button key={cinema.id} type="button" role="option" aria-selected={selectedCinemaId === cinema.id} className={cn('cinema-nav-picker-option', selectedCinemaId === cinema.id && 'cinema-nav-picker-option-selected')} onClick={() => handleSelect(cinema.id)}>
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  <span className="min-w-0 truncate">{cinema.name}{cinema.city ? ` · ${cinema.city}` : ''}</span>
                </button>
              ))}
              {filteredCinemas.length === 0 && <p className="px-3 py-4 text-xs text-white/45">No cinemas match that search.</p>}
            </div>
          </>
        )}
      </div>
      {error && (
        <p role="status" className="cinema-nav-picker-error">
          Cinema list unavailable. <button type="button" onClick={() => void fetchCinemas(true)} disabled={loading}>{loading ? <span className="inline-flex items-center gap-1"><LoaderCircle className="h-3 w-3 animate-spin" />{t.common.loading}</span> : t.common.retry}</button>
        </p>
      )}
      {!loading && !error && cinemas.length === 0 && (
        <p className="cinema-nav-picker-error" role="status">No cinemas available yet.</p>
      )}
    </div>
  );
};

export const Navbar: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuthStore();
  const { language, setLanguage } = useSettingsStore();
  const selectedLanguageOption =
    LANGUAGE_OPTIONS.find((option) => option.value === language) ?? LANGUAGE_OPTIONS[0];

  const [searchQuery, setSearchQuery] = useState('');
  const [languageOpen, setLanguageOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const languageRef = useRef<HTMLDivElement>(null);

  const navLinks = [
    { name: t.nav.home, path: '/', icon: Home, end: true },
    { name: 'Movies', path: '/movies', icon: Ticket, end: false },
    { name: t.nav.cinemas, path: '/cinemas', icon: MapPin, end: false },
    { name: t.nav.offers, path: '/promotion', icon: Gift, end: false },
    { name: t.nav.fnb, path: '/fnb', icon: ShoppingBag, end: true },
    { name: t.nav.membership, path: '/membership', icon: Crown, end: true },
  ];

  useEffect(() => {
    setLanguageOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const updateScrolled = () => setScrolled(window.scrollY > 40);
    updateScrolled();
    window.addEventListener('scroll', updateScrolled, { passive: true });
    return () => window.removeEventListener('scroll', updateScrolled);
  }, []);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!languageRef.current?.contains(event.target as Node)) setLanguageOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLanguageOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const closeMenus = () => {
    setMobileMenuOpen(false);
  };

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileMenuOpen]);

  const handleSearchSubmit = (query: string) => {
    if (!query.trim()) return;
    closeMenus();
    navigate(`/movies?search=${encodeURIComponent(query.trim())}`);
  };

  const handleTicketClick = () => {
    closeMenus();
    navigate('/history');
  };

  const goToAuth = (path: '/login' | '/register') => {
    navigate(`${path}?redirect=${encodeURIComponent(location.pathname)}`);
  };

  const handleSuggestionSelect = (movieId: string) => {
    closeMenus();
    navigate(`/movies/${movieId}`);
  };

  return (
    <header
      className={cn(
        'sticky top-0 z-40 w-full border-b border-[#303847]/70 text-[#e2e2e9] transition-colors duration-200',
        scrolled
          ? 'bg-[#0c0e13]/95 backdrop-blur-xl shadow-[0_4px_24px_rgba(0,0,0,0.55)]'
          : 'bg-[#0c0e13]/85 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.45)]',
      )}
    >
      {/* Primary Obsidian Header Bar */}
      <PageContainer className="flex h-[72px] items-center justify-between gap-4">
        {/* Left: Single Brand Logo + Primary Nav Pills */}
        <div className="flex min-w-0 items-center gap-4 xl:gap-6">
          <Link
            to="/"
            onClick={closeMenus}
            className="flex shrink-0 items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0c0e13]"
            aria-label="Legend Cinema Home"
          >
            <CinematiqueLogo className="h-7 w-auto object-contain sm:h-8" />
          </Link>

          <nav className="hidden lg:flex min-w-0 items-center gap-1" aria-label="Primary navigation">
            {navLinks.map((link) => (
              <NavLink
                key={link.name}
                to={link.path}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    'whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold tracking-wide transition-all xl:px-3',
                    isActive
                      ? 'bg-[#E50914] text-white shadow-[0_0_16px_rgba(229,9,20,0.45)]'
                      : 'text-[#94a3b8] hover:bg-[#282a2f] hover:text-[#e2e2e9]',
                  )
                }
              >
                {link.name}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Right: Search, Cinema Picker, Tickets, Notifications, User, Language */}
        <div className="flex shrink-0 items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => navigate('/movies')}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#303847] bg-[#1a1b21] text-[#94a3b8] transition-colors hover:bg-[#282a2f] hover:text-[#e2e2e9] xl:hidden"
            aria-label={t.nav.searchMovies}
          >
            <Search className="h-4 w-4" />
          </button>

          <div className="hidden w-40 shrink-0 xl:block 2xl:w-52">
            <SearchAutocomplete
              size="sm"
              value={searchQuery}
              onChange={setSearchQuery}
              onSubmit={handleSearchSubmit}
              onSelect={handleSuggestionSelect}
            />
          </div>

          <div className="hidden shrink-0 md:block">
            <CinemaSelector onSelect={closeMenus} />
          </div>

          {/* Ticket Button */}
          <button
            type="button"
            onClick={handleTicketClick}
            title={t.nav.ticket}
            aria-label={t.nav.ticket}
            className="hidden h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#303847] bg-[#1a1b21] px-3 text-xs font-semibold text-[#e2e2e9] transition-colors hover:border-[#f9bc45]/50 hover:bg-[#282a2f] sm:flex"
          >
            <Ticket className="h-4 w-4 shrink-0 text-[#f9bc45]" />
            <span className="hidden 2xl:inline">{t.nav.ticket}</span>
          </button>

          <NotificationModal
            isAuthenticated={isAuthenticated}
            triggerLabel={t.nav.notifications}
            onSignIn={() => goToAuth('/login')}
            onCreateAccount={() => goToAuth('/register')}
          />

          {/* Account / Join Now */}
          {isAuthenticated && user ? (
            <UserMenu user={user} />
          ) : (
            <Link
              to="/login"
              className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-[#303847] bg-[#1a1b21] px-3.5 text-xs font-bold text-[#e2e2e9] transition-colors hover:border-[#E50914]/60 hover:bg-[#282a2f]"
            >
              <UserIcon className="h-3.5 w-3.5 text-[#E50914]" />
              <span>{t.nav.joinNow}</span>
            </Link>
          )}

          {/* Language Selector */}
          <div ref={languageRef} className="relative hidden shrink-0 sm:block">
            <button
              type="button"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#303847] bg-[#1a1b21] px-2.5 text-xs font-semibold text-[#e2e2e9] transition-colors hover:border-[#f9bc45]/50 hover:bg-[#282a2f] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
              aria-label={t.nav.selectLanguage}
              aria-haspopup="menu"
              aria-expanded={languageOpen}
              onClick={() => setLanguageOpen((open) => !open)}
            >
              <span className="flex h-4 w-4 items-center justify-center overflow-hidden rounded-full text-sm leading-none" aria-hidden="true">
                {selectedLanguageOption.flag}
              </span>
              <span className="font-semibold uppercase">{selectedLanguageOption.shortLabel}</span>
              <ChevronDown className={cn('h-3.5 w-3.5 text-[#94a3b8] transition-transform', languageOpen && 'rotate-180')} />
            </button>
            {languageOpen && (
              <div
                className="absolute right-0 top-full z-[100] mt-2 w-44 overflow-hidden rounded-xl border border-[#303847] bg-[#1e1f25] p-1 text-[#e2e2e9] shadow-2xl backdrop-blur-md"
                role="menu"
                aria-label="Language options"
              >
                {LANGUAGE_OPTIONS.map((option) => {
                  const selected = option.value === language;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setLanguage(option.value);
                        setLanguageOpen(false);
                      }}
                      className={cn(
                        'flex h-11 w-full items-center justify-between gap-3 rounded-lg px-3 text-left text-sm font-semibold transition-colors hover:bg-[#282a2f]',
                        selected ? 'text-[#f9bc45] font-bold' : 'text-[#e2e2e9]/85',
                      )}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-5 w-5 items-center justify-center overflow-hidden rounded-full text-base leading-none" aria-hidden="true">
                          {option.flag}
                        </span>
                        <span className="truncate">{option.label}</span>
                      </span>
                      {selected && <Check className="h-4 w-4 shrink-0 text-[#f9bc45]" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="button"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#303847] bg-[#1a1b21] text-[#e2e2e9] transition-colors hover:bg-[#282a2f] lg:hidden"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </PageContainer>

      <AnimatePresence>
        {mobileMenuOpen && (
          <>
            <motion.button
              type="button"
              className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm lg:hidden"
              aria-label="Close navigation menu"
              onClick={closeMenus}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            />
            <motion.div
              className="fixed bottom-0 right-0 top-0 z-50 flex w-[min(360px,88vw)] flex-col border-l border-white/10 bg-[#0e0e11] p-5 text-white shadow-2xl lg:hidden overflow-y-auto"
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-white/10 shrink-0">
                <Link to="/" onClick={closeMenus} className="flex items-center">
                  <CinematiqueLogo className="h-7 w-auto object-contain" />
                </Link>
                <button
                  type="button"
                  onClick={closeMenus}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 border border-white/10 text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  aria-label="Close menu"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Search Bar */}
              <div className="mb-4">
                <SearchAutocomplete
                  size="sm"
                  value={searchQuery}
                  onChange={setSearchQuery}
                  onSubmit={handleSearchSubmit}
                  onSelect={handleSuggestionSelect}
                />
              </div>

              {/* Navigation Links */}
              <nav className="space-y-1" aria-label="Mobile public navigation">
                {navLinks.map((link) => {
                  const Icon = link.icon;
                  return (
                    <NavLink
                      key={link.name}
                      to={link.path}
                      end={link.end}
                      onClick={closeMenus}
                      className={({ isActive }) =>
                        cn(
                          'flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition-colors',
                          isActive ? 'bg-[var(--primary)]/15 text-white font-bold border border-[var(--primary)]/30' : 'text-zinc-400 hover:bg-white/5 hover:text-white',
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon className={cn('h-5 w-5 shrink-0', isActive ? 'text-[var(--primary)]' : 'text-zinc-400')} />
                          <span>{link.name}</span>
                        </>
                      )}
                    </NavLink>
                  );
                })}
              </nav>

              {/* Cinema Selector */}
              <div className="mt-4 border-t border-white/10 pt-4">
                <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Location / រោងភាពយន្ត</p>
                <CinemaSelector onSelect={closeMenus} mobile />
              </div>

              {/* Language Switcher */}
              <div className="mt-4 border-t border-white/10 pt-4 pb-2">
                <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-2">Language / ភាសា</p>
                <LanguageSwitcher />
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </header>
  );
};
