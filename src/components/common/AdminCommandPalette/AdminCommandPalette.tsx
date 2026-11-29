import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CornerDownLeft, Plus, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import type { AdminNavSection } from '@/layouts/adminNav';

/** Pages with a dedicated /create route (see AppRoutes). */
const CREATABLE = new Set([
  'movieCategories', 'movies', 'locations', 'theaters', 'screens', 'seats', 'shows',
  'bookings', 'bookingSeats', 'orders', 'orderItems', 'promotions',
  'productCategories', 'products', 'payments', 'paymentTransactions', 'users',
]);

interface Command {
  id: string;
  label: string;
  group: string;
  path: string;
  icon: React.ElementType;
  isCreate: boolean;
}

export interface AdminCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  sections: AdminNavSection[];
}

export const AdminCommandPalette: React.FC<AdminCommandPaletteProps> = ({ isOpen, onClose, sections }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const listId = useId();

  const commands = useMemo<Command[]>(() => {
    const addNew = t('admin.addNew', 'Add New');
    return sections.flatMap((section) => {
      const group = t(section.label.key, section.label.fallback);
      return section.items.flatMap((navItem) => {
        const base: Command = {
          id: navItem.id,
          label: t(navItem.label.key, navItem.label.fallback),
          group,
          path: navItem.path,
          icon: navItem.icon,
          isCreate: false,
        };
        if (!CREATABLE.has(navItem.id)) return [base];
        return [
          base,
          {
            ...base,
            id: `${navItem.id}:create`,
            label: `${addNew} · ${t(navItem.singular.key, navItem.singular.fallback)}`,
            path: `${navItem.path}/create`,
            isCreate: true,
          },
        ];
      });
    });
  }, [sections, t]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return commands.filter((command) => !command.isCreate);
    return commands.filter((command) =>
      `${command.label} ${command.group}`.toLowerCase().includes(q),
    );
  }, [commands, query]);

  // Reset whenever it opens; focus the search box.
  useEffect(() => {
    if (!isOpen) return;
    setQuery('');
    setActiveIndex(0);
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const frame = window.requestAnimationFrame(() => inputRef.current?.focus());
    return () => {
      window.cancelAnimationFrame(frame);
      document.body.style.overflow = previousOverflow;
      if (previouslyFocused && document.contains(previouslyFocused)) previouslyFocused.focus();
    };
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  const run = (command: Command | undefined) => {
    if (!command) return;
    onClose();
    navigate(command.path);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        setActiveIndex((index) => (results.length ? (index + 1) % results.length : 0));
        break;
      case 'ArrowUp':
        event.preventDefault();
        setActiveIndex((index) => (results.length ? (index - 1 + results.length) % results.length : 0));
        break;
      case 'Enter':
        event.preventDefault();
        run(results[activeIndex]);
        break;
      case 'Escape':
        event.preventDefault();
        onClose();
        break;
      case 'Tab':
        // Combobox pattern: focus stays in the input, arrows move through results.
        event.preventDefault();
        break;
    }
  };

  const optionId = (index: number) => `${listId}-option-${index}`;

  const palette = (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex items-start justify-center px-4 pt-[12vh]">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={t('admin.quickJump', 'Jump to page')}
            initial={{ opacity: 0, y: shouldReduceMotion ? 0 : -8, scale: shouldReduceMotion ? 1 : 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: shouldReduceMotion ? 0 : -8, scale: shouldReduceMotion ? 1 : 0.98 }}
            transition={{ duration: 0.15, ease: 'easeOut' }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-[#303847] bg-[#1C2230] shadow-2xl shadow-black/70"
            onKeyDown={handleKeyDown}
          >
            <div className="flex items-center gap-3 border-b border-[#262E40] px-4">
              <Search className="h-4 w-4 shrink-0 text-[#A0A7B4]" aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder={t('admin.searchPages', 'Search pages and actions…')}
                role="combobox"
                aria-expanded="true"
                aria-controls={listId}
                aria-autocomplete="list"
                aria-activedescendant={results.length ? optionId(activeIndex) : undefined}
                className="h-14 w-full bg-transparent text-sm text-white placeholder:text-[#64748B] focus:outline-none"
              />
              <kbd className="hidden shrink-0 rounded border border-[#303847] bg-[#121722] px-1.5 py-0.5 text-[10px] font-semibold text-[#A0A7B4] sm:inline">
                Esc
              </kbd>
            </div>

            <ul ref={listRef} id={listId} role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
              {results.length === 0 && (
                <li className="px-3 py-10 text-center text-xs text-[#A0A7B4]">
                  {t('admin.noResults', 'No matching pages')}
                </li>
              )}
              {results.map((command, index) => {
                const Icon = command.isCreate ? Plus : command.icon;
                const active = index === activeIndex;
                return (
                  <li
                    key={command.id}
                    id={optionId(index)}
                    data-index={index}
                    role="option"
                    aria-selected={active}
                    onMouseMove={() => setActiveIndex(index)}
                    onClick={() => run(command)}
                    className={cn(
                      'flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-xs transition-colors',
                      active ? 'bg-[#E50914]/15 text-white' : 'text-[#94A3B8]',
                    )}
                  >
                    <span
                      className={cn(
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
                        active ? 'bg-[#E50914] text-white' : 'bg-[#121722] text-[#94A3B8]',
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1 truncate font-semibold">{command.label}</span>
                    <span className="shrink-0 text-[10px] uppercase tracking-wider text-[#64748B]">
                      {command.group}
                    </span>
                    {active && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-[#A0A7B4]" aria-hidden="true" />}
                  </li>
                );
              })}
            </ul>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return typeof document !== 'undefined' ? createPortal(palette, document.body) : null;
};
