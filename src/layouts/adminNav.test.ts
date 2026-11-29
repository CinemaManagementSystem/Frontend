import { describe, expect, it } from 'vitest';
import { ADMIN_NAV, getAdminNav, isNavItemActive, matchAdminRoute } from './adminNav';

const find = (id: string) => ADMIN_NAV.flatMap((s) => s.items).find((i) => i.id === id)!;

describe('isNavItemActive', () => {
  it('matches the page and nested routes', () => {
    expect(isNavItemActive(find('movies'), '/admin/movies')).toBe(true);
    expect(isNavItemActive(find('movies'), '/admin/movies/create')).toBe(true);
    expect(isNavItemActive(find('promotions'), '/admin/promotions/7/edit')).toBe(true);
  });

  it('does not confuse sibling paths sharing a prefix', () => {
    expect(isNavItemActive(find('products'), '/admin/product-categories')).toBe(false);
    expect(isNavItemActive(find('payments'), '/admin/payment-transactions')).toBe(false);
  });

  it('treats /admin/security as the audit log page', () => {
    expect(isNavItemActive(find('auditLogs'), '/admin/security')).toBe(true);
  });
});

describe('matchAdminRoute', () => {
  it.each([
    ['/admin/movies', 'movies', 'list'],
    ['/admin/movie-categories/create', 'movieCategories', 'create'],
    ['/admin/promotions/12', 'promotions', 'detail'],
    ['/admin/promotions/12/edit', 'promotions', 'edit'],
    ['/admin/security', 'auditLogs', 'list'],
  ])('%s → %s (%s)', (path, id, mode) => {
    const match = matchAdminRoute(path);
    expect(match?.item.id).toBe(id);
    expect(match?.mode).toBe(mode);
  });

  it('returns null for unknown routes', () => {
    expect(matchAdminRoute('/admin/settings')).toBeNull();
  });
});

describe('getAdminNav', () => {
  const ids = (role: string) => getAdminNav(role).flatMap((s) => s.items.map((i) => i.id));

  it('hides admin-only pages from staff and drops empty sections', () => {
    const staff = ids('STAFF');
    expect(staff).not.toContain('users');
    expect(staff).not.toContain('auditLogs');
    expect(getAdminNav('STAFF').map((s) => s.id)).not.toContain('membership');
  });

  it('shows everything to admins, including ROLE_-prefixed roles', () => {
    expect(ids('ROLE_ADMIN')).toHaveLength(ADMIN_NAV.flatMap((s) => s.items).length);
  });
});
