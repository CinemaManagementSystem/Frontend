import {
  Armchair,
  BadgeCheck,
  Building2,
  CalendarClock,
  Clapperboard,
  CreditCard,
  Crown,
  Images,
  LayoutDashboard,
  MapPin,
  Megaphone,
  MonitorPlay,
  Package,
  Popcorn,
  ReceiptText,
  ShieldCheck,
  ShoppingCart,
  Tags,
  Ticket,
  Users,
  UtensilsCrossed,
  type LucideIcon,
} from 'lucide-react';
import { normalizeUserRole } from '@/lib/authRole';
import type { UserRole } from '@/types/auth';

/** A translatable string: i18n key plus the English fallback. */
export interface NavLabel {
  key: string;
  fallback: string;
}

export interface AdminNavItem {
  id: string;
  path: string;
  icon: LucideIcon;
  label: NavLabel;
  /** Singular noun used for "Add New X" / "Edit X" page titles. */
  singular: NavLabel;
  /** Header title when it should differ from the sidebar label. */
  title?: NavLabel;
  /** Roles allowed to see the item. Omitted = every admin-area role. */
  roles?: UserRole[];
  /** Extra exact paths that should also mark this item active. */
  aliases?: string[];
}

export interface AdminNavSection {
  id: string;
  label: NavLabel;
  items: AdminNavItem[];
}

const ADMIN_ONLY: UserRole[] = ['ADMIN'];

const item = (
  id: string,
  path: string,
  icon: LucideIcon,
  label: [string, string],
  singular: [string, string],
  extra: Partial<Pick<AdminNavItem, 'title' | 'roles' | 'aliases'>> = {},
): AdminNavItem => ({
  id,
  path,
  icon,
  label: { key: label[0], fallback: label[1] },
  singular: { key: singular[0], fallback: singular[1] },
  ...extra,
});

export const ADMIN_NAV: AdminNavSection[] = [
  {
    id: 'cinema',
    label: { key: 'admin.cinema', fallback: 'Cinema' },
    items: [
      item('dashboard', '/admin/dashboard', LayoutDashboard, ['admin.dashboard', 'Dashboard'], ['admin.dashboard', 'Dashboard'], {
        title: { key: 'admin.overview', fallback: 'Overview & Analytics' },
      }),
      item('movieCategories', '/admin/movie-categories', Tags, ['admin.categories', 'Categories'], ['admin.singular.category', 'Category']),
      item('movies', '/admin/movies', Clapperboard, ['admin.movies', 'Movies'], ['admin.singular.movie', 'Movie']),
      item('locations', '/admin/locations', MapPin, ['admin.locations', 'Locations'], ['admin.singular.location', 'Location']),
      item('theaters', '/admin/theaters', Building2, ['admin.theaters', 'Theaters'], ['admin.singular.theater', 'Theater']),
      item('screens', '/admin/screens', MonitorPlay, ['admin.screens', 'Screens'], ['admin.singular.screen', 'Screen']),
      item('seats', '/admin/seats', Armchair, ['admin.seats', 'Seats'], ['admin.singular.seat', 'Seat']),
      item('shows', '/admin/shows', CalendarClock, ['admin.shows', 'Shows'], ['admin.singular.show', 'Show']),
    ],
  },
  {
    id: 'sales',
    label: { key: 'admin.sales', fallback: 'Sales' },
    items: [
      item('bookings', '/admin/bookings', Ticket, ['admin.bookings', 'Bookings'], ['admin.singular.booking', 'Booking']),
      item('bookingSeats', '/admin/booking-seats', BadgeCheck, ['admin.bookingSeats', 'Booking Seats'], ['admin.singular.bookingSeat', 'Booking Seat']),
      item('orders', '/admin/orders', ShoppingCart, ['admin.orders', 'Orders'], ['admin.singular.order', 'Order']),
      item('orderItems', '/admin/order-items', UtensilsCrossed, ['admin.orderItems', 'Order Items'], ['admin.singular.orderItem', 'Order Item']),
      item('promotions', '/admin/promotions', Megaphone, ['admin.promotions', 'Promotions'], ['admin.singular.promotion', 'Promotion']),
    ],
  },
  {
    id: 'products',
    label: { key: 'admin.products', fallback: 'Products' },
    items: [
      item('productCategories', '/admin/product-categories', Package, ['admin.productCategories', 'Product Categories'], ['admin.singular.productCategory', 'Product Category']),
      item('products', '/admin/products', Popcorn, ['admin.allProducts', 'All Products'], ['admin.singular.product', 'Product'], {
        title: { key: 'admin.products', fallback: 'Products' },
      }),
    ],
  },
  {
    id: 'payments',
    label: { key: 'admin.payments', fallback: 'Payments' },
    items: [
      item('payments', '/admin/payments', CreditCard, ['admin.allPayments', 'All Payments'], ['admin.singular.payment', 'Payment'], {
        title: { key: 'admin.payments', fallback: 'Payments' },
      }),
      item('paymentTransactions', '/admin/payment-transactions', ReceiptText, ['admin.paymentTransactions', 'Payment Transactions'], ['admin.singular.paymentTransaction', 'Payment Transaction']),
    ],
  },
  {
    id: 'membership',
    label: { key: 'admin.membership', fallback: 'Membership' },
    items: [
      // Backend: /api/admin/memberships/** is ADMIN-only.
      item('membershipPlans', '/admin/membership-plans', Crown, ['admin.plans', 'Plans'], ['admin.singular.plan', 'Plan'], { roles: ADMIN_ONLY }),
      item('membershipMembers', '/admin/membership-members', Users, ['admin.members', 'Members'], ['admin.singular.member', 'Member'], { roles: ADMIN_ONLY }),
    ],
  },
  {
    id: 'administration',
    label: { key: 'admin.administration', fallback: 'Administration' },
    items: [
      item('banners', '/admin/banners', Images, ['admin.banners', 'Banners'], ['admin.singular.banner', 'Banner']),
      // Backend: /api/users/** is ADMIN-only.
      item('users', '/admin/users', Users, ['admin.users', 'Users'], ['admin.singular.user', 'User'], { roles: ADMIN_ONLY }),
      item('auditLogs', '/admin/audit-logs', ShieldCheck, ['admin.auditLogs', 'Security & Audit Log'], ['admin.auditLogs', 'Security & Audit Log'], {
        roles: ADMIN_ONLY,
        aliases: ['/admin/security'],
      }),
    ],
  },
];

export const SETTINGS_PATH = '/admin/settings';

export function canSeeNavItem(navItem: AdminNavItem, role: unknown): boolean {
  return !navItem.roles || navItem.roles.includes(normalizeUserRole(role));
}

/** Sections filtered to what the role may see; empty sections are dropped. */
export function getAdminNav(role: unknown): AdminNavSection[] {
  return ADMIN_NAV.map((section) => ({
    ...section,
    items: section.items.filter((navItem) => canSeeNavItem(navItem, role)),
  })).filter((section) => section.items.length > 0);
}

/** True for the item's own page and anything nested under it (create, :id, :id/edit). */
export function isNavItemActive(navItem: AdminNavItem, pathname: string): boolean {
  const path = pathname.replace(/\/+$/, '') || '/';
  return (
    path === navItem.path ||
    path.startsWith(`${navItem.path}/`) ||
    (navItem.aliases?.includes(path) ?? false)
  );
}

export type AdminPageMode = 'list' | 'create' | 'edit' | 'detail';

export interface AdminRouteMatch {
  section: AdminNavSection;
  item: AdminNavItem;
  mode: AdminPageMode;
}

export function matchAdminRoute(pathname: string): AdminRouteMatch | null {
  for (const section of ADMIN_NAV) {
    for (const navItem of section.items) {
      if (!isNavItemActive(navItem, pathname)) continue;
      const path = pathname.replace(/\/+$/, '');
      let mode: AdminPageMode = 'list';
      if (path.startsWith(`${navItem.path}/`)) {
        const rest = path.slice(navItem.path.length);
        if (rest === '/create') mode = 'create';
        else if (rest.endsWith('/edit')) mode = 'edit';
        else mode = 'detail';
      }
      return { section, item: navItem, mode };
    }
  }
  return null;
}
