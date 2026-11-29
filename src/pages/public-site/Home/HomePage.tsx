import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  ChevronRight,
  Compass,
  Crown,
  Layers,
  LockOpen,
  Percent,
  PlayCircle,
  Popcorn,
  Sparkles,
  Star,
  Ticket,
  Volume2,
  Armchair,
  Monitor,
  BellRing,
} from 'lucide-react';
import { useMovieStore } from '@/store/movieStore';
import { useCinemaStore } from '@/store/cinemaStore';
import { useSettingsStore } from '@/store/settingsStore';
import { useAuthStore } from '@/store/authStore';
import { BannerCarousel, MarketingBannerStage } from '@/components/common/BannerCarousel';
import { SectionTabs } from '@/components/common/SectionTabs/SectionTabs';
import { DateSelector } from '@/components/common/DateSelector/DateSelector';
import { MovieGrid } from '@/components/common/MovieGrid/MovieGrid';
import { MovieCardSkeleton } from '@/components/common/Skeleton/Skeleton';
import { getCinemaDate, isUpcomingShowtime, parseShowtimeStart } from '@/lib/showtime';
import { productService } from '@/services/productService';
import type { FnbItem } from '@/types/product';
import { FeaturedFnbPreview } from './components/FeaturedFnbPreview';
import { useTranslation } from '@/i18n';
import { cn } from '@/lib/utils';

type ListingTab = 'NOW_SHOWING' | 'COMING_SOON';
type ExperienceFilter = 'ALL' | 'IMAX' | '2D' | '3D' | 'VIP' | 'DOLBY';

const EXPERIENCE_FILTERS: { id: ExperienceFilter; label: string }[] = [
  { id: 'ALL', label: 'All Experiences' },
  { id: 'IMAX', label: 'IMAX Laser' },
  { id: '3D', label: '3D / 4DX' },
  { id: '2D', label: 'Dolby Atmos 2D' },
  { id: 'VIP', label: 'Gold VIP' },
];

const dateFormatter = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat('en-US', { ...options, timeZone: 'UTC' }).format(new Date(`${date}T12:00:00Z`));

const getDateString = (date: Date) => date.toISOString().slice(0, 10);

function daysUntilRelease(releaseDate: string, today: string): number | null {
  const target = Date.parse(`${releaseDate}T00:00:00Z`);
  const base = Date.parse(`${today}T00:00:00Z`);
  if (!Number.isFinite(target) || !Number.isFinite(base)) return null;
  const diff = Math.ceil((target - base) / 86_400_000);
  return diff > 0 ? diff : null;
}

export const HomePage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { movies, showtimes, searchQuery, fetchCatalog, loading, error } = useMovieStore();
  const { cinemas, selectedCinemaId, selectCinema, fetchCinemas } = useCinemaStore();
  const language = useSettingsStore((state) => state.language);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const [activeListingTab, setActiveListingTab] = useState<ListingTab>('NOW_SHOWING');
  const [selectedExperience, setSelectedExperience] = useState<ExperienceFilter>('ALL');
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedMonth, setSelectedMonth] = useState('');
  const [featuredFnb, setFeaturedFnb] = useState<FnbItem[]>([]);
  const [fnbLoading, setFnbLoading] = useState(true);

  useEffect(() => {
    void fetchCatalog();
    void fetchCinemas();
  }, [fetchCatalog, fetchCinemas]);

  useEffect(() => {
    let cancelled = false;
    if (!isAuthenticated) {
      setFeaturedFnb([]);
      setFnbLoading(false);
      return () => {
        cancelled = true;
      };
    }

    setFnbLoading(true);
    productService
      .getFeaturedFnbItems(6)
      .then((items) => {
        if (!cancelled) setFeaturedFnb(items);
      })
      .catch(() => {
        if (!cancelled) setFeaturedFnb([]);
      })
      .finally(() => {
        if (!cancelled) setFnbLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const today = getCinemaDate();

  const upcomingShowtimes = useMemo(() => {
    return showtimes
      .filter((showtime) => isUpcomingShowtime(showtime))
      .filter((showtime) => selectedCinemaId === 'ALL' || showtime.cinemaId === selectedCinemaId)
      .sort((first, second) => parseShowtimeStart(first.startTime) - parseShowtimeStart(second.startTime));
  }, [showtimes, selectedCinemaId]);

  const availableDates = useMemo(() => {
    return [...new Set(upcomingShowtimes.map((showtime) => showtime.date))];
  }, [upcomingShowtimes]);

  const dateCards = useMemo(() => {
    const firstDate = new Date(`${today}T12:00:00Z`);
    const dates = Array.from({ length: 7 }, (_, index) => {
      const date = new Date(firstDate);
      date.setUTCDate(firstDate.getUTCDate() + index);
      return getDateString(date);
    });
    return [...new Set([...dates, ...availableDates])].sort().map((date) => ({
      dateStr: date,
      dayName: date === today ? t.home.today : dateFormatter(date, { weekday: 'short' }),
      dayNum: dateFormatter(date, { day: 'numeric' }),
      monthName: dateFormatter(date, { month: 'short' }),
      isToday: date === today,
      hasShowtimes: availableDates.includes(date),
    }));
  }, [availableDates, today, t.home.today]);

  useEffect(() => {
    const firstBookableDate = availableDates.find((date) => date >= today) ?? today;
    setSelectedDate((current) => (dateCards.some((date) => date.dateStr === current) ? current : firstBookableDate));
  }, [availableDates, dateCards, today]);

  const selectedDateShowtimes = useMemo(() => {
    return upcomingShowtimes.filter((showtime) => {
      if (showtime.date !== selectedDate) return false;
      if (selectedExperience === 'ALL') return true;
      const fmt = (showtime.format || '').toUpperCase();
      const hall = (showtime.hallName || '').toUpperCase();
      if (selectedExperience === 'IMAX') return fmt.includes('IMAX') || hall.includes('IMAX');
      if (selectedExperience === '3D') return fmt.includes('3D') || fmt.includes('4DX');
      if (selectedExperience === '2D') return fmt.includes('2D') || fmt.includes('ATMOS');
      if (selectedExperience === 'VIP') return fmt.includes('VIP') || hall.includes('VIP') || hall.includes('GOLD');
      return true;
    });
  }, [selectedDate, selectedExperience, upcomingShowtimes]);

  const selectedMovieIds = useMemo(() => {
    return new Set(selectedDateShowtimes.map((showtime) => showtime.movieId));
  }, [selectedDateShowtimes]);

  const comingSoonMonths = useMemo(() => {
    return [...new Set(movies.filter((movie) => movie.status === 'COMING_SOON').map((movie) => movie.releaseDate.slice(0, 7)))]
      .sort()
      .slice(0, 6);
  }, [movies]);

  const monthCards = useMemo(() => {
    return comingSoonMonths.map((month) => ({
      id: month,
      label: new Intl.DateTimeFormat(language === 'km' ? 'km-KH' : 'en-US', {
        month: 'long',
        timeZone: 'UTC',
      }).format(new Date(`${month}-01T12:00:00Z`)),
    }));
  }, [comingSoonMonths, language]);

  useEffect(() => {
    setSelectedMonth((current) => (comingSoonMonths.includes(current) ? current : (comingSoonMonths[0] ?? '')));
  }, [comingSoonMonths]);

  const filteredMovies = useMemo(() => {
    const normalizedSearch = searchQuery.trim().toLowerCase();
    const hasDateListings = activeListingTab === 'NOW_SHOWING' && selectedDate !== '';
    return movies.filter((movie) => {
      const matchesListing =
        movie.status === activeListingTab || (activeListingTab === 'NOW_SHOWING' && movie.status === 'FEATURED');
      const matchesDate = !hasDateListings || selectedMovieIds.has(movie.id);
      const matchesSearch =
        !normalizedSearch ||
        movie.title.toLowerCase().includes(normalizedSearch) ||
        movie.genres.some((genre) => genre.toLowerCase().includes(normalizedSearch));
      return matchesListing && matchesDate && matchesSearch;
    });
  }, [activeListingTab, movies, searchQuery, selectedDate, selectedMovieIds]);

  const nowShowingMovies = useMemo(
    () => movies.filter((m) => m.status === 'NOW_SHOWING' || m.status === 'FEATURED'),
    [movies],
  );
  const comingSoonMovies = useMemo(
    () => movies.filter((m) => m.status === 'COMING_SOON'),
    [movies],
  );

  const heroMovie = useMemo(
    () => movies.find((m) => m.status === 'FEATURED') ?? nowShowingMovies[0] ?? movies[0] ?? null,
    [movies, nowShowingMovies],
  );

  const flagshipCinemas = useMemo(() => cinemas.slice(0, 2), [cinemas]);

  const scrollToBookingMatrix = () => {
    const el = document.getElementById('home-movies');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="home-page min-h-screen overflow-x-clip bg-[#111318] pb-20 text-[#e2e2e9]">
      {/* Immersive Obsidian Cinematic Hero */}
      {heroMovie && (
        <section className="relative w-full overflow-hidden bg-[#0c0e13]">
          {(heroMovie.backdropUrl || heroMovie.posterUrl) && (
            <div
              className="absolute inset-0 h-full w-full scale-105 bg-cover bg-center bg-no-repeat transition-transform duration-1000 ease-out"
              style={{ backgroundImage: `url(${heroMovie.backdropUrl || heroMovie.posterUrl})` }}
              aria-hidden="true"
            />
          )}
          {/* Directional Obsidian Scrims & Ambient Scarlet Bleed */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#111318] via-[#111318]/65 to-[#0c0e13]/85" />
          <div className="absolute inset-0 w-full bg-gradient-to-r from-[#111318] via-[#111318]/85 to-transparent lg:w-3/4" />
          <div className="pointer-events-none absolute -top-40 -left-40 h-96 w-96 rounded-full bg-[#E50914]/20 blur-[130px]" />

          <div className="container-main relative z-10 flex min-h-[540px] flex-col justify-end pt-20 pb-24 sm:min-h-[600px]">
            {/* Live Micro Badges */}
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E50914]/90 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-[0_0_16px_rgba(229,9,20,0.6)]">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping" />
                {heroMovie.status === 'COMING_SOON' ? 'Coming Soon' : 'Now Showing'}
              </span>
              <span className="rounded bg-[#f9bc45]/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#f9bc45]">
                IMAX / Dolby Atmos
              </span>
              {heroMovie.durationMinutes > 0 && (
                <span className="rounded bg-[#282a2f]/80 px-2.5 py-1 text-[10px] font-semibold text-[#e9bcb6]">
                  {heroMovie.durationMinutes} min
                </span>
              )}
              {heroMovie.genres?.slice(0, 2).map((genre) => (
                <span key={genre} className="rounded bg-[#282a2f]/80 px-2.5 py-1 text-[10px] font-semibold text-[#e9bcb6]">
                  {genre}
                </span>
              ))}
            </div>

            {/* Headline & Synopsis */}
            <div className="max-w-3xl space-y-4">
              <h1 className="font-heading-display text-3xl font-extrabold uppercase leading-none tracking-tight text-[#e2e2e9] drop-shadow-2xl sm:text-5xl">
                {heroMovie.title}
              </h1>
              {heroMovie.description && (
                <p className="max-w-2xl text-sm leading-relaxed text-[#e9bcb6]/90 sm:text-base line-clamp-3">
                  {heroMovie.description}
                </p>
              )}

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigate(`/movies/${heroMovie.id}`)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#E50914] px-7 py-3.5 font-heading-display text-sm font-bold text-[#fff7f6] shadow-[0_0_24px_-4px_rgba(229,9,20,0.7)] transition-all duration-300 hover:brightness-110 sm:text-base"
                >
                  <Ticket className="h-5 w-5" />
                  <span>Book Tickets Now</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/movies/${heroMovie.id}`)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#303847] bg-[#282a2f]/70 px-6 py-3.5 font-heading-display text-sm font-semibold text-[#e2e2e9] backdrop-blur-md shadow-md transition-colors hover:bg-[#33353a] sm:text-base"
                >
                  <PlayCircle className="h-5 w-5 text-[#f9bc45]" />
                  <span>Showtimes &amp; Trailer</span>
                </button>
                {heroMovie.rating > 0 && (
                  <div className="hidden items-center gap-2 pl-3 text-xs text-[#94a3b8] xl:flex">
                    <Star className="h-5 w-5 fill-[#f9bc45] text-[#f9bc45]" />
                    <span className="tabular-numeric font-heading-display text-lg font-bold text-[#e2e2e9]">
                      {heroMovie.rating.toFixed(1)}
                    </span>
                    <span>/ 10 Audience Rating</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Interactive Floating Quick Booking Bar */}
      <div className={cn('container-main relative z-20 w-full', heroMovie ? '-mt-10' : 'pt-8')} id="booking-matrix">
        <div className="rounded-2xl border border-[#303847] bg-[#282a2f]/90 p-4 shadow-2xl backdrop-blur-2xl">
          <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-12">
            {/* Cinema Complex Picker */}
            <div className="flex items-center gap-3 rounded-xl bg-[#1a1b21] p-2.5 md:col-span-4 border border-[#303847]/60">
              <Building2 className="ml-1.5 h-5 w-5 shrink-0 text-[#f9bc45]" />
              <div className="min-w-0 flex-1 pr-1">
                <label htmlFor="quick-cinema-select" className="block text-[10px] font-bold uppercase tracking-wider text-[#e9bcb6]">
                  Auditorium Complex
                </label>
                <select
                  id="quick-cinema-select"
                  value={selectedCinemaId}
                  onChange={(e) => selectCinema(e.target.value)}
                  className="w-full cursor-pointer bg-transparent font-heading-display text-sm font-semibold text-[#e2e2e9] focus:outline-none"
                >
                  <option value="ALL" className="bg-[#282a2f] text-[#e2e2e9]">
                    All Cinema Locations
                  </option>
                  {cinemas.map((cinema) => (
                    <option key={cinema.id} value={cinema.id} className="bg-[#282a2f] text-[#e2e2e9]">
                      {cinema.name}{cinema.city ? ` · ${cinema.city}` : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Date Pills */}
            <div className="flex items-center justify-between gap-1 rounded-xl bg-[#1a1b21] p-1 md:col-span-4 border border-[#303847]/60">
              {dateCards.slice(0, 3).map((d) => {
                const active = selectedDate === d.dateStr;
                return (
                  <button
                    key={d.dateStr}
                    type="button"
                    onClick={() => {
                      setActiveListingTab('NOW_SHOWING');
                      setSelectedDate(d.dateStr);
                    }}
                    className={cn(
                      'flex-1 rounded-lg px-2 py-2 text-center transition-all',
                      active
                        ? 'bg-[#33353a] text-[#e2e2e9] shadow-sm'
                        : 'text-[#94a3b8] hover:bg-[#33353a]/50 hover:text-[#e2e2e9]',
                    )}
                  >
                    <span className={cn('block text-[10px] font-bold uppercase', active ? 'text-[#f9bc45]' : 'text-[#94a3b8]')}>
                      {d.dayName}
                    </span>
                    <span className="tabular-numeric block font-heading-display text-sm font-bold">
                      {d.monthName} {d.dayNum}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Experience Filter */}
            <div className="flex items-center gap-2.5 rounded-xl bg-[#1a1b21] p-2.5 md:col-span-2 border border-[#303847]/60">
              <Layers className="ml-1 h-5 w-5 shrink-0 text-[#ffb4aa]" />
              <div className="min-w-0 flex-1 pr-1">
                <label htmlFor="quick-format-select" className="block text-[10px] font-bold uppercase tracking-wider text-[#e9bcb6]">
                  Experience
                </label>
                <select
                  id="quick-format-select"
                  value={selectedExperience}
                  onChange={(e) => setSelectedExperience(e.target.value as ExperienceFilter)}
                  className="w-full cursor-pointer bg-transparent font-heading-display text-sm font-semibold text-[#e2e2e9] focus:outline-none"
                >
                  {EXPERIENCE_FILTERS.map((f) => (
                    <option key={f.id} value={f.id} className="bg-[#282a2f] text-[#e2e2e9]">
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Find Seats Trigger */}
            <div className="md:col-span-2">
              <button
                type="button"
                onClick={scrollToBookingMatrix}
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#E50914] px-4 py-3.5 font-heading-display text-sm font-bold text-[#fff7f6] shadow-[0_0_20px_-2px_rgba(229,9,20,0.5)] transition-all hover:brightness-110"
              >
                <span>Find Seats</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Optional Promotional Home Banners if configured */}
      <MarketingBannerStage section="HOME" autoPlayInterval={5000} showCaptions={false} className="mt-6 border-0 bg-transparent py-2" />

      {error && movies.length === 0 && (
        <section className="container-main py-24 text-center" role="alert">
          <Ticket className="mx-auto h-10 w-10 text-[#E50914]" />
          <h1 className="mt-5 font-heading-display text-3xl font-extrabold text-[#e2e2e9]">{t.home.unableToLoad}</h1>
          <p className="mt-3 text-sm text-[#94a3b8]">{t.home.catalogueError}</p>
          <button
            type="button"
            onClick={() => void fetchCatalog()}
            className="mt-6 rounded-lg bg-[#E50914] px-5 py-3 text-sm font-bold text-white shadow-[0_0_20px_rgba(229,9,20,0.4)] transition hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {t.home.tryAgain}
          </button>
        </section>
      )}

      {/* Section 1: Now Showing Matrix */}
      <section id="home-movies" className="container-main scroll-mt-24 pt-12 sm:pt-14">
        <div className="mb-6 flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div>
            <div className="mb-1.5 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#E50914]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb4aa]">
                In Projection Halls
              </span>
            </div>
            <SectionTabs
              tabs={[
                { id: 'NOW_SHOWING', label: t.home.nowShowing, count: nowShowingMovies.length },
                { id: 'COMING_SOON', label: t.home.comingSoon, count: comingSoonMovies.length },
              ]}
              activeTab={activeListingTab}
              onTabChange={(tab) => setActiveListingTab(tab as ListingTab)}
              variant="home"
            />
          </div>

          {/* Experience Filter Rail */}
          <div className="flex items-center gap-1.5 overflow-x-auto rounded-xl border border-[#303847]/70 bg-[#1a1b21] p-1 scrollbar-none">
            {EXPERIENCE_FILTERS.map((filter) => {
              const active = selectedExperience === filter.id;
              return (
                <button
                  key={filter.id}
                  type="button"
                  onClick={() => setSelectedExperience(filter.id)}
                  className={cn(
                    'whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors',
                    active
                      ? 'bg-[#282a2f] text-[#e2e2e9] shadow-sm'
                      : 'text-[#94a3b8] hover:text-[#e2e2e9]',
                  )}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 lg:gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <MovieCardSkeleton key={i} />
            ))}
          </div>
        ) : (
          <>
            {/* Date / Month Picker */}
            <div
              className="mt-4 mb-8"
              role="tabpanel"
              id={`panel-${activeListingTab}`}
              aria-labelledby={`tab-${activeListingTab}`}
            >
              {activeListingTab === 'NOW_SHOWING' ? (
                <DateSelector
                  dateList={dateCards}
                  selectedDate={selectedDate}
                  onSelectDate={setSelectedDate}
                  className="border-0 bg-transparent px-0 pt-0"
                  showLabel={false}
                  variant="home"
                />
              ) : (
                <div className="no-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto md:gap-5" aria-label="Coming soon months">
                  {monthCards.map((month) => (
                    <button
                      key={month.id}
                      type="button"
                      onClick={() => setSelectedMonth(month.id)}
                      aria-pressed={selectedMonth === month.id}
                      className={cn(
                        'h-16 min-w-[130px] snap-start rounded-xl border px-4 py-2 text-sm font-bold transition-colors duration-200',
                        selectedMonth === month.id
                          ? 'border-[#f9bc45] bg-[#282a2f] text-[#f9bc45] shadow-[0_0_20px_rgba(245,185,66,0.2)]'
                          : 'border-[#303847] bg-[#1a1b21] text-[#94a3b8] hover:text-[#e2e2e9]',
                      )}
                    >
                      {month.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Movie Grid */}
            <MovieGrid
              key={`${activeListingTab}-${selectedDate}-${selectedExperience}-${searchQuery}`}
              movies={filteredMovies}
              onMovieClick={(movie) => navigate(`/movies/${movie.id}`)}
              emptyMessage={activeListingTab === 'COMING_SOON' ? t.home.noUpcoming : t.home.noFilmsMatch}
              className="mt-6"
              variant="home"
            />
          </>
        )}

        {/* Section 2: Coming Soon Anticipated Releases */}
        {comingSoonMovies.length > 0 && (
          <section className="mt-16 border-t border-[#303847]/60 pt-12" aria-label="Coming Soon Previews">
            <div className="mb-6 flex items-end justify-between gap-4">
              <div>
                <div className="mb-1 flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#f9bc45]" />
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#f9bc45]">
                    Auditorium Previews
                  </span>
                </div>
                <h2 className="font-heading-display text-2xl font-extrabold uppercase tracking-tight text-[#e2e2e9] sm:text-4xl">
                  Coming <span className="text-[#f9bc45]">Soon</span>
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/coming-soon')}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#303847] bg-[#1a1b21] px-4 py-2 text-xs font-semibold text-[#e2e2e9] transition-colors hover:border-[#f9bc45]/50 hover:bg-[#282a2f]"
              >
                <span>View All</span>
                <ArrowRight className="h-4 w-4 text-[#f9bc45]" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
              {comingSoonMovies.slice(0, 3).map((movie) => {
                const daysLeft = daysUntilRelease(movie.releaseDate, today);
                return (
                  <article
                    key={movie.id}
                    onClick={() => navigate(`/movies/${movie.id}`)}
                    className="group relative flex cursor-pointer flex-col justify-between overflow-hidden rounded-xl border border-[#303847]/80 bg-[#1a1b21] p-4 shadow-lg transition-all duration-300 hover:-translate-y-1 hover:border-[#f9bc45]/50"
                  >
                    <div>
                      <div className="relative mb-4 h-56 w-full overflow-hidden rounded-lg bg-[#282a2f]">
                        <img
                          src={movie.backdropUrl || movie.posterUrl}
                          alt={movie.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          loading="lazy"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#1a1b21] via-transparent to-transparent" />
                        {daysLeft !== null && (
                          <span className="tabular-numeric absolute top-3 left-3 rounded bg-[#0c0e13]/85 px-2.5 py-0.5 text-xs font-semibold text-[#f9bc45]">
                            In {daysLeft} Days
                          </span>
                        )}
                        <span className="absolute top-3 right-3 rounded bg-[#282a2f]/90 px-2 py-0.5 text-[10px] font-bold uppercase text-[#e2e2e9]">
                          {movie.releaseDate}
                        </span>
                      </div>
                      <h3 className="font-heading-display text-lg font-semibold text-[#e2e2e9] group-hover:text-[#f9bc45] transition-colors">
                        {movie.title}
                      </h3>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#94a3b8] line-clamp-2">
                        {movie.description || 'Upcoming theatrical presentation in our premium auditoriums.'}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between pt-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#f9bc45]">
                        {(movie.genres || []).slice(0, 2).join(' · ') || 'Premiere Presentation'}
                      </span>
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#33353a] px-3 py-1.5 text-xs font-semibold text-[#e2e2e9] transition-colors group-hover:bg-[#37393f] group-hover:text-[#f9bc45]">
                        <BellRing className="h-3.5 w-3.5" />
                        Details
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Section 3: Featured Theaters & VIP Lounges */}
        {flagshipCinemas.length > 0 && (
          <section className="mt-16 border-t border-[#303847]/60 pt-12" aria-label="Featured Theaters">
            <div className="mb-6">
              <div className="mb-1 flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#f9bc45]" />
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#f9bc45]">
                  Flagship Auditoriums
                </span>
              </div>
              <h2 className="font-heading-display text-2xl font-extrabold uppercase tracking-tight text-[#e2e2e9] sm:text-4xl">
                Featured <span className="text-[#f9bc45]">Theaters &amp; Lounges</span>
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-[#94a3b8]">
                Architectural luxury meets uncompromising projection technology across Cambodia&apos;s premier cinema destinations.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {flagshipCinemas.map((cinema, idx) => (
                <article
                  key={cinema.id}
                  onClick={() => navigate(`/cinemas/${encodeURIComponent(cinema.id)}`)}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-[#303847]/80 bg-[#1a1b21] shadow-xl transition-all duration-300 hover:border-[#f9bc45]/50"
                >
                  <div className="relative h-56 w-full overflow-hidden bg-gradient-to-br from-[#282a2f] via-[#1a1b21] to-[#0c0e13]">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_70%_20%,rgba(249,188,69,0.18),transparent_55%),radial-gradient(circle_at_20%_80%,rgba(229,9,20,0.18),transparent_55%)]" />
                    <div className="absolute top-4 left-4 flex gap-2">
                      <span className="rounded bg-[#f9bc45] px-2.5 py-1 text-[10px] font-bold uppercase text-[#422d00]">
                        {idx === 0 ? 'Flagship' : 'VIP Suites'}
                      </span>
                      <span className="rounded bg-[#0c0e13]/80 px-2.5 py-1 text-[10px] font-semibold text-[#e2e2e9]">
                        {cinema.status}
                      </span>
                    </div>
                    <div className="absolute right-4 bottom-4 left-4 flex items-end justify-between gap-4">
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-[#f9bc45]">
                          {cinema.city || cinema.locationName || 'Phnom Penh'}
                        </span>
                        <h3 className="truncate font-heading-display text-2xl font-bold text-[#e2e2e9]">
                          {cinema.name}
                        </h3>
                        {cinema.address && (
                          <p className="mt-0.5 truncate text-xs text-[#94a3b8]">{cinema.address}</p>
                        )}
                      </div>
                      <span className="rounded-full bg-[#33353a] p-2.5 text-[#e2e2e9] transition-colors group-hover:bg-[#f9bc45] group-hover:text-[#422d00]">
                        <Compass className="h-5 w-5" />
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between gap-4 p-5">
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-lg bg-[#1e1f25] p-3 text-center">
                        <Monitor className="mx-auto h-5 w-5 text-[#f9bc45]" />
                        <p className="mt-1 text-[10px] font-bold uppercase text-[#94a3b8]">Screen</p>
                        <p className="font-heading-display text-sm font-semibold text-[#e2e2e9]">
                          {idx === 0 ? 'IMAX Laser' : 'Christie 4K'}
                        </p>
                      </div>
                      <div className="rounded-lg bg-[#1e1f25] p-3 text-center">
                        <Volume2 className="mx-auto h-5 w-5 text-[#f9bc45]" />
                        <p className="mt-1 text-[10px] font-bold uppercase text-[#94a3b8]">Acoustics</p>
                        <p className="font-heading-display text-sm font-semibold text-[#e2e2e9]">Dolby Atmos</p>
                      </div>
                      <div className="rounded-lg bg-[#1e1f25] p-3 text-center">
                        <Armchair className="mx-auto h-5 w-5 text-[#f9bc45]" />
                        <p className="mt-1 text-[10px] font-bold uppercase text-[#94a3b8]">Comfort</p>
                        <p className="font-heading-display text-sm font-semibold text-[#e2e2e9]">
                          {idx === 0 ? 'Power Recline' : 'Duo Daybeds'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-[#94a3b8]">
                      <span>Instant Bakong KHQR &amp; Express Pickup</span>
                      <span className="inline-flex items-center gap-1 font-semibold text-[#f9bc45] group-hover:underline">
                        Hall Schedules <ChevronRight className="h-4 w-4" />
                      </span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {/* Section 4: Popular Food & Drinks */}
        <div className="mt-14 border-t border-[#303847]/60 pt-4">
          <FeaturedFnbPreview items={featuredFnb} loading={fnbLoading} />
        </div>

        {/* Section 5: CineBook Prestige Membership Banner */}
        <section className="pt-8 pb-6" aria-label="Prestige Membership">
          <div className="relative overflow-hidden rounded-2xl border border-[#303847] bg-gradient-to-r from-[#282a2f] via-[#1e1f25] to-[#282a2f] p-6 shadow-2xl sm:p-10">
            <div className="pointer-events-none absolute -top-20 -right-20 h-80 w-80 rounded-full bg-[#f9bc45]/15 blur-[90px]" />
            <div className="pointer-events-none absolute -bottom-20 -left-20 h-80 w-80 rounded-full bg-[#E50914]/20 blur-[90px]" />

            <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-8">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#f9bc45]/20 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#f9bc45]">
                  <Crown className="h-3.5 w-3.5" />
                  Elevated Cinephile Status
                </div>
                <h2 className="font-heading-display text-3xl font-extrabold uppercase tracking-tight text-[#e2e2e9] sm:text-4xl">
                  CineBook <span className="text-[#f9bc45]">Prestige</span> Membership
                </h2>
                <p className="max-w-2xl text-sm leading-relaxed text-[#e9bcb6]/90 sm:text-base">
                  Immerse yourself in privilege. Unlock ticket discounts across premier auditoriums, complimentary gourmet popcorn upgrades, and priority invites to advance screenings.
                </p>

                <div className="grid grid-cols-1 gap-4 pt-2 sm:grid-cols-3">
                  <div className="flex items-center gap-3">
                    <Percent className="h-6 w-6 shrink-0 text-[#f9bc45]" />
                    <div>
                      <p className="font-heading-display text-sm font-bold text-[#e2e2e9]">Ticket Discounts</p>
                      <p className="text-xs text-[#94a3b8]">Every day, every hall</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Popcorn className="h-6 w-6 shrink-0 text-[#f9bc45]" />
                    <div>
                      <p className="font-heading-display text-sm font-bold text-[#e2e2e9]">F&amp;B Perks</p>
                      <p className="text-xs text-[#94a3b8]">Gourmet concession savings</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <LockOpen className="h-6 w-6 shrink-0 text-[#f9bc45]" />
                    <div>
                      <p className="font-heading-display text-sm font-bold text-[#e2e2e9]">VIP Priority</p>
                      <p className="text-xs text-[#94a3b8]">Premiere screening access</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-start justify-center lg:col-span-4 lg:items-end">
                <div className="w-full max-w-sm rounded-xl border border-[#303847] bg-[#0c0e13]/85 p-6 text-center shadow-lg backdrop-blur-md">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#94a3b8]">
                    Membership Access Pass
                  </span>
                  <div className="mt-2 mb-4 flex items-baseline justify-center gap-1">
                    <Sparkles className="mr-1 h-5 w-5 text-[#f9bc45]" />
                    <span className="tabular-numeric font-heading-display text-3xl font-extrabold text-[#f9bc45]">
                      VIP Tiers
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/membership')}
                    className="w-full rounded-lg bg-[#f9bc45] px-4 py-3 font-heading-display text-sm font-bold text-[#422d00] shadow-[0_0_20px_-3px_rgba(245,185,66,0.5)] transition-all hover:brightness-105"
                  >
                    Join Prestige VIP
                  </button>
                  <p className="mt-2.5 text-xs text-[#94a3b8]">Instant Bakong KHQR activation</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </section>

      <section className="container-main my-10 sm:my-12" aria-labelledby="whats-new-title">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <div className="mb-1 flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-[#E50914]" />
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#ffb4aa]">
                Special Promotions
              </span>
            </div>
            <h2 id="whats-new-title" className="font-heading-display text-2xl font-extrabold uppercase tracking-tight text-[#e2e2e9] sm:text-3xl">
              What&apos;s <span className="text-[#E50914]">New</span>
            </h2>
          </div>
        </div>

        <BannerCarousel
          section="OFFER"
          autoPlayInterval={6000}
        />
      </section>
    </div>
  );
};
