import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/lib/utils';
import { useAdminPageMeta } from '@/layouts/useAdminPageMeta';

export interface AdminPageHeaderProps {
  /** Defaults to the route's page name (same as the top bar). */
  title?: React.ReactNode;
  description?: React.ReactNode;
  /** Buttons on the right (primary action last). */
  actions?: React.ReactNode;
  /** Small element next to the title, e.g. a status badge. */
  badge?: React.ReactNode;
  /** Defaults to the sidebar section of the current route. */
  eyebrow?: React.ReactNode;
  /** Defaults to the sidebar icon of the current route. */
  icon?: React.ElementType | null;
  /** Back link. Defaults to the parent list page on create/edit/detail routes; pass `false` to hide. */
  back?: { to: string; label: string } | false;
  /** Runs before following the back link; call `event.preventDefault()` to stay. */
  onBack?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
  className?: string;
}

/** The one page header used across every admin page — only the name and actions change. */
export const AdminPageHeader: React.FC<AdminPageHeaderProps> = ({
  title,
  description,
  actions,
  badge,
  eyebrow,
  icon,
  back,
  onBack,
  className,
}) => {
  const { t } = useTranslation();
  const meta = useAdminPageMeta();
  const Icon = icon === undefined ? meta.icon : icon;
  const backLink =
    back === false ? null
    : back ?? (meta.parent ? { to: meta.parent.path, label: meta.parent.label } : null);

  return (
    <section
      className={cn(
        'flex flex-col gap-4 rounded-xl border border-[#262E40] bg-[#151922] p-5 lg:flex-row lg:items-center lg:justify-between',
        className,
      )}
    >
      <div className="min-w-0">
        {backLink && (
          <Link
            to={backLink.to}
            onClick={onBack}
            className="mb-3 inline-flex items-center gap-1.5 rounded text-xs font-semibold text-[#A0A7B4] transition-colors hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {t('admin.backTo', { name: backLink.label, defaultValue: 'Back to {{name}}' })}
          </Link>
        )}
        <div className="flex items-start gap-3.5">
          {Icon && (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E50914]/25 bg-[#E50914]/10 text-[#E50914]">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#E50914]">
              {eyebrow ?? meta.sectionLabel}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="font-heading-display text-2xl font-extrabold tracking-tight text-white sm:text-[1.75rem]">
                {title ?? meta.title}
              </h1>
              {badge}
            </div>
            {description && <p className="mt-1 max-w-2xl text-sm text-[#A0A7B4]">{description}</p>}
          </div>
        </div>
      </div>
      {actions && (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center lg:shrink-0 lg:justify-end">
          {actions}
        </div>
      )}
    </section>
  );
};
