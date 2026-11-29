import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronDown, Film, LogOut, Settings, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/store/authStore";
import { Avatar } from "@/components/ui/Avatar/Avatar";
import { cn } from "@/lib/utils";
import { normalizeUserRole } from "@/lib/authRole";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import {
  SETTINGS_PATH,
  getAdminNav,
  isNavItemActive,
  type AdminNavSection,
} from "@/layouts/adminNav";

const COLLAPSED_STORAGE_KEY = "admin.sidebar.collapsed";

function readCollapsed(): Record<string, boolean> {
  try {
    const raw = localStorage.getItem(COLLAPSED_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? (parsed as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function writeCollapsed(value: Record<string, boolean>) {
  try {
    localStorage.setItem(COLLAPSED_STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Storage can be unavailable (private mode); collapsing still works for this session.
  }
}

export interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  onRequestLogout: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen = false, onClose, onRequestLogout }) => {
  const { pathname } = useLocation();
  const { t } = useTranslation();
  const user = useAuthStore((state) => state.user);
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const asideRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const sections = useMemo(() => getAdminNav(user?.role), [user?.role]);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>(readCollapsed);

  const isSectionActive = (section: AdminNavSection) =>
    section.items.some((navItem) => isNavItemActive(navItem, pathname));

  // Make sure the section holding the current page is expanded after navigation.
  useEffect(() => {
    const active = sections.find((section) =>
      section.items.some((navItem) => isNavItemActive(navItem, pathname)),
    );
    if (!active) return;
    setCollapsed((prev) => {
      if (!prev[active.id]) return prev;
      const next = { ...prev, [active.id]: false };
      writeCollapsed(next);
      return next;
    });
  }, [pathname, sections]);

  const toggleSection = (id: string) => {
    setCollapsed((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      writeCollapsed(next);
      return next;
    });
  };

  // Mobile drawer: when closed it is off-screen, so remove it from tab order and the a11y tree.
  const drawerHidden = !isDesktop && !isOpen;
  useEffect(() => {
    asideRef.current?.toggleAttribute("inert", drawerHidden);
  }, [drawerHidden]);

  // Mobile drawer: Escape closes, body scroll is locked, focus moves into the drawer.
  const drawerOpen = !isDesktop && isOpen;
  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose?.();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [drawerOpen, onClose]);

  const settingsActive = pathname === SETTINGS_PATH || pathname.startsWith(`${SETTINGS_PATH}/`);

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/75 backdrop-blur-sm transition-opacity lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        ref={asideRef}
        id="admin-sidebar"
        aria-label={t("admin.portal", "Admin Portal")}
        className={cn(
          "flex h-screen shrink-0 flex-col justify-between overflow-hidden border-r border-[#262E40] bg-[#121722]",
          "fixed inset-y-0 left-0 z-50 w-72 transition-transform duration-300 ease-in-out lg:static lg:z-auto lg:h-full lg:w-64 lg:translate-x-0",
          isOpen ? "translate-x-0 shadow-2xl shadow-black/80" : "-translate-x-full lg:translate-x-0",
        )}
      >
        <div className="flex min-h-0 flex-1 flex-col">
          {/* Brand */}
          <div className="flex h-16 shrink-0 items-center justify-between border-b border-[#262E40] px-5 sm:px-6">
            <Link
              to="/admin/dashboard"
              onClick={onClose}
              className="group flex items-center gap-3 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#E50914] shadow-[0_0_16px_rgba(229,9,20,0.45)] transition-transform group-hover:scale-105">
                <Film className="h-5 w-5 text-white" aria-hidden="true" />
              </div>
              <div>
                <p className="font-heading-display text-base font-extrabold uppercase leading-tight tracking-wider text-white">
                  CINEMA<span className="text-[#E50914]">TIQUE</span>
                </p>
                <span className="block text-[10px] font-bold uppercase leading-relaxed tracking-widest text-[#A0A7B4]">
                  {t("admin.portal", "Admin Portal")}
                </span>
              </div>
            </Link>
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg p-1.5 text-[#A0A7B4] transition-colors hover:bg-[#1C2230] hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] lg:hidden"
              aria-label={t("admin.closeMenu", "Close menu")}
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Navigation */}
          <nav
            aria-label={t("admin.mainNavigation", "Admin navigation")}
            className="flex-1 space-y-3 overflow-y-auto p-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {sections.map((section) => {
              const open = !collapsed[section.id];
              const sectionActive = isSectionActive(section);
              const listId = `admin-nav-${section.id}`;
              return (
                <div key={section.id}>
                  <button
                    type="button"
                    onClick={() => toggleSection(section.id)}
                    aria-expanded={open}
                    aria-controls={listId}
                    className={cn(
                      "grid h-7 w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg px-2.5 text-[10px] font-bold uppercase leading-none tracking-wider transition-colors",
                      "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]",
                      sectionActive ? "text-[#e2e2e9]" : "text-[#64748B] hover:text-[#e2e2e9]",
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-left">{t(section.label.key, section.label.fallback)}</span>
                      {!open && sectionActive && (
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#E50914]" aria-hidden="true" />
                      )}
                    </span>
                    <ChevronDown
                      aria-hidden="true"
                      className={cn("h-3.5 w-3.5 shrink-0 transition-transform", !open && "-rotate-90")}
                    />
                  </button>
                  <ul id={listId} hidden={!open} className="mt-1 space-y-0.5">
                    {section.items.map((navItem) => {
                      const Icon = navItem.icon;
                      const active = isNavItemActive(navItem, pathname);
                      const label = t(navItem.label.key, navItem.label.fallback);
                      return (
                        <li key={navItem.id}>
                          <Link
                            to={navItem.path}
                            onClick={onClose}
                            title={label}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "relative flex h-9 items-center gap-2.5 rounded-lg px-3 text-xs font-medium leading-none transition-all",
                              "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]",
                              active
                                ? "bg-[#E50914] font-semibold text-white shadow-[0_0_16px_rgba(229,9,20,0.4)]"
                                : "text-[#94A3B8] hover:bg-[#1C2230] hover:text-white",
                            )}
                          >
                            <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                            <span className="truncate leading-relaxed">{label}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </nav>
        </div>

        {/* Bottom Section */}
        <div className="shrink-0 space-y-2 border-t border-[#262E40] bg-[#121722] p-3">
          <Link
            to={SETTINGS_PATH}
            onClick={onClose}
            aria-current={settingsActive ? "page" : undefined}
            className={cn(
              "flex h-9 items-center gap-2.5 rounded-lg px-3 text-xs font-semibold leading-none transition-colors",
              "focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]",
              settingsActive
                ? "bg-[#E50914] text-white shadow-[0_0_16px_rgba(229,9,20,0.4)]"
                : "text-[#94A3B8] hover:bg-[#1C2230] hover:text-white",
            )}
          >
            <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">{t("admin.settings", "Settings")}</span>
          </Link>

          {user && (
            <div className="flex min-w-0 items-center gap-2 rounded-xl border border-[#262E40] bg-[#1C2230] p-2">
              <Link
                to={SETTINGS_PATH}
                onClick={onClose}
                title={t("admin.openProfile", "Open profile settings")}
                className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1 transition hover:bg-[#232A3B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
              >
                <Avatar
                  src={user.avatar}
                  alt=""
                  className="h-8 w-8 shrink-0 rounded-full border border-[#F5B942]/70"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-bold leading-tight text-white">
                    {user.name ?? user.username}
                  </p>
                  <p className="truncate text-[10px] leading-tight text-[#A0A7B4]">{user.email}</p>
                  <p className="truncate text-[9px] font-bold uppercase leading-tight tracking-wider text-[#F5B942]">
                    {t(`admin.role.${normalizeUserRole(user.role)}`, normalizeUserRole(user.role))}
                  </p>
                </div>
              </Link>
              <button
                type="button"
                onClick={onRequestLogout}
                title={t("admin.signOut", "Sign out")}
                aria-label={t("admin.signOut", "Sign out")}
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#94A3B8] transition-colors hover:bg-rose-500/10 hover:text-rose-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
};
