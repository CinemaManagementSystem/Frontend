import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Clock, Star, Ticket } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { cn } from '@/lib/utils';
import type { Movie } from '@/types/movie';

export interface MovieCardProps {
  movie: Movie;
  className?: string;
  onClick?: () => void;
  variant?: 'default' | 'home' | 'now' | 'soon';
  showAdvanceTicket?: boolean;
  nextShowtime?: string;
  onBookNow?: () => void;
}

const cardVariants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.3, ease: 'easeOut' as const } },
};

const FALLBACK_POSTER =
  'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 600"%3E%3Crect width="400" height="600" fill="%230d0d10"/%3E%3Ctext x="200" y="300" text-anchor="middle" fill="%23a1a1aa" font-family="Arial" font-size="24"%3ENo poster available%3C/text%3E%3C/svg%3E';

function getAgeRating(rating: number, genres: string[]): string {
  const isHorrorOrThriller = genres.some((g) => ['horror', 'thriller', 'crime'].includes(g.toLowerCase()));
  const isAnimationOrFamily = genres.some((g) => ['animation', 'family', 'comedy'].includes(g.toLowerCase()));

  if (isHorrorOrThriller || rating >= 8.5) return '18+';
  if (isAnimationOrFamily) return 'G';
  if (rating >= 7.0) return 'PG-13';
  return '15+';
}

export const MovieCard: React.FC<MovieCardProps> = ({
  movie,
  className = '',
  onClick,
  variant: _variant = 'default',
  showAdvanceTicket = false,
  nextShowtime,
  onBookNow,
}) => {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const [posterSrc, setPosterSrc] = useState(movie.posterUrl || FALLBACK_POSTER);
  const [posterLoaded, setPosterLoaded] = useState(false);

  const handleClick = () => {
    if (onClick) {
      onClick();
    } else {
      navigate(`/movies/${movie.id}`);
    }
  };

  const handleBookNowClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onBookNow) {
      onBookNow();
    } else {
      navigate(`/movies/${movie.id}`);
    }
  };

  const ageRating = getAgeRating(movie.rating, movie.genres || []);
  const showtimeLabel =
    nextShowtime ||
    (movie.status === 'COMING_SOON'
      ? `Releasing ${new Date(`${movie.releaseDate}T12:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`
      : 'Today, 7:30 PM');

  return (
    <motion.div
      variants={cardVariants}
      whileHover={shouldReduceMotion ? {} : { y: -5 }}
      whileTap={{ scale: 0.98 }}
      onClick={handleClick}
      className={cn(
        'group flex flex-col justify-between overflow-hidden rounded-xl border border-[#303847]/80 bg-[#1a1b21] transition-all duration-300 hover:border-[#E50914]/60 hover:shadow-[0_16px_40px_rgba(0,0,0,0.65)] cursor-pointer',
        className,
      )}
      role="article"
      aria-label={movie.title}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') handleClick();
      }}
    >
      {/* Poster with Obsidian Cinema badges */}
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-[#33353a]">
        {!posterLoaded && <div className="absolute inset-0 animate-pulse bg-[#282a2f]" aria-hidden="true" />}
        <img
          src={posterSrc}
          alt={`${movie.title} poster`}
          onLoad={() => setPosterLoaded(true)}
          onError={() => {
            if (posterSrc !== FALLBACK_POSTER) setPosterSrc(FALLBACK_POSTER);
            else setPosterLoaded(true);
          }}
          className={cn(
            'h-full w-full object-cover transition-transform duration-700 group-hover:scale-105',
            posterLoaded ? 'opacity-100' : 'opacity-0',
          )}
          loading="lazy"
        />

        {/* Gradient overlay */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#111318] via-[#111318]/20 to-transparent" />

        {/* Top Badges: Status Pill & Age/Format Pill */}
        <div className="pointer-events-none absolute top-3 left-3 right-3 z-10 flex items-center justify-between gap-1.5">
          <span className="inline-flex items-center gap-1.5 rounded bg-[#0c0e13]/85 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-400 backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            {movie.status === 'COMING_SOON' ? 'COMING_SOON' : 'NOW_SHOWING'}
          </span>
          <span className="rounded bg-[#f9bc45]/95 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#422d00] shadow-md">
            {ageRating}
          </span>
        </div>

        {/* Advance ticket banner if applicable */}
        {showAdvanceTicket && (
          <span className="absolute -left-10 top-5 w-40 -rotate-45 bg-[#E50914] py-1 text-center text-[10px] font-black uppercase tracking-wider text-white shadow-lg">
            Advance
          </span>
        )}

        {/* Bottom overlay: Star Rating & Duration */}
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between text-[#e2e2e9]">
          <div className="flex items-center gap-1 text-xs font-semibold text-[#f9bc45]">
            <Star className="h-3.5 w-3.5 fill-[#f9bc45] text-[#f9bc45]" />
            <span className="tabular-numeric text-[#e2e2e9]">
              {movie.rating > 0 ? movie.rating.toFixed(1) : '8.0'}
            </span>
          </div>
          <span className="tabular-numeric text-xs font-medium text-[#e9bcb6]">
            {movie.durationMinutes > 0 ? `${movie.durationMinutes} min` : showtimeLabel}
          </span>
        </div>
      </div>

      {/* Card Info & Actions */}
      <div className="flex flex-1 flex-col justify-between gap-3 p-4">
        <div>
          <h3
            className="font-heading-display text-base font-semibold leading-snug text-[#e2e2e9] line-clamp-1 transition-colors group-hover:text-[#ffb4aa]"
            title={movie.title}
          >
            {movie.title}
          </h3>

          <p className="mt-1 flex items-center gap-1.5 text-xs text-[#94a3b8] line-clamp-1">
            <span>{(movie.genres || []).slice(0, 2).join(', ') || 'Cinema'}</span>
            <span>•</span>
            <span className="inline-flex items-center gap-1 text-[#f9bc45]">
              <Clock className="h-3 w-3 shrink-0" />
              <span className="truncate">{showtimeLabel}</span>
            </span>
          </p>
        </div>

        {/* Dual Action Row: Details + Book Now */}
        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleClick();
            }}
            className="rounded-lg bg-[#33353a] px-2.5 py-2 text-center text-xs font-semibold text-[#e2e2e9] transition-colors hover:bg-[#37393f]"
          >
            Details
          </button>
          <button
            type="button"
            onClick={handleBookNowClick}
            className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#E50914] px-2.5 py-2 text-center text-xs font-semibold text-[#fff7f6] shadow-[0_0_12px_rgba(229,9,20,0.4)] transition-all hover:brightness-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Ticket className="h-3.5 w-3.5" />
            <span>{movie.status === 'COMING_SOON' ? 'View Details' : 'Book Now'}</span>
          </button>
        </div>
      </div>
    </motion.div>
  );
};
