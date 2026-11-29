import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Settings, type LucideIcon } from 'lucide-react';
import { SETTINGS_PATH, matchAdminRoute, type AdminPageMode } from './adminNav';

export interface AdminCrumb {
  label: string;
  to?: string;
}

export interface AdminPageMeta {
  /** Page name, e.g. "Movies" or "Add New Movie". */
  title: string;
  /** Sidebar section the page lives in, e.g. "Cinema". */
  sectionLabel: string;
  icon: LucideIcon | null;
  mode: AdminPageMode;
  /** Parent page for nested routes (create/edit/detail). */
  parent: { label: string; path: string } | null;
  crumbs: AdminCrumb[];
}

/** Title, section, icon and breadcrumb for the current admin route — one source for every header. */
export function useAdminPageMeta(): AdminPageMeta {
  const { pathname } = useLocation();
  const { t } = useTranslation();

  return useMemo((): AdminPageMeta => {
    if (pathname === SETTINGS_PATH || pathname.startsWith(`${SETTINGS_PATH}/`)) {
      const account = t('admin.account', 'Account');
      return {
        title: t('admin.settings', 'Settings'),
        sectionLabel: account,
        icon: Settings,
        mode: 'list',
        parent: null,
        crumbs: [{ label: account }],
      };
    }

    const match = matchAdminRoute(pathname);
    if (!match) {
      return {
        title: t('admin.dashboard', 'Dashboard'),
        sectionLabel: t('admin.portal', 'Admin Portal'),
        icon: null,
        mode: 'list',
        parent: null,
        crumbs: [],
      };
    }

    const { section, item, mode } = match;
    const sectionLabel = t(section.label.key, section.label.fallback);
    const itemLabel = t(item.label.key, item.label.fallback);
    const name = t(item.singular.key, item.singular.fallback);

    if (mode === 'list') {
      const titleLabel = item.title ?? item.label;
      return {
        title: t(titleLabel.key, titleLabel.fallback),
        sectionLabel,
        icon: item.icon,
        mode,
        parent: null,
        crumbs: [{ label: sectionLabel }],
      };
    }

    const title =
      mode === 'create' ? t('admin.createTitle', { name, defaultValue: 'Add New {{name}}' })
      : mode === 'edit' ? t('admin.editTitle', { name, defaultValue: 'Edit {{name}}' })
      : t('admin.detailTitle', { name, defaultValue: '{{name}} Details' });

    return {
      title,
      sectionLabel,
      icon: item.icon,
      mode,
      parent: { label: itemLabel, path: item.path },
      crumbs: [{ label: sectionLabel }, { label: itemLabel, to: item.path }],
    };
  }, [pathname, t]);
}
