import React, { useRef } from 'react';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion } from 'motion/react';
import type { CoachId } from '../types/nutrition';
import { COACHES } from '../utils/coaches';

interface CoachCarouselProps {
  selectedCoach: CoachId;
  onSelectCoach: (coachId: CoachId) => void;
  compact?: boolean;
}

export function CoachCarousel({
  selectedCoach,
  onSelectCoach,
  compact = false,
}: CoachCarouselProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Partial<Record<CoachId, HTMLButtonElement | null>>>({});

  const scrollByCard = (direction: -1 | 1) => {
    const container = scrollRef.current;
    if (!container) return;
    const step = compact ? 216 : 284;
    container.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const handleChoose = (coachId: CoachId) => {
    onSelectCoach(coachId);
    cardRefs.current[coachId]?.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  };

  return (
    <div className={compact ? 'space-y-2' : 'space-y-3'}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-[#636961]">
          Swipe or click arrows to pick your coach
        </p>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => scrollByCard(-1)}
            aria-label="Scroll coaches left"
            className="w-8 h-8 rounded-full bg-white border border-[#E7E5DC] hover:bg-[#FAF9F5] text-[#17261C] flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCard(1)}
            aria-label="Scroll coaches right"
            className="w-8 h-8 rounded-full bg-white border border-[#E7E5DC] hover:bg-[#FAF9F5] text-[#17261C] flex items-center justify-center cursor-pointer transition-colors"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        role="radiogroup"
        aria-label="Choose your coach"
        className="flex gap-3 overflow-x-auto snap-x snap-mandatory scroll-smooth pb-1 px-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {COACHES.map((coach) => {
          const isSelected = selectedCoach === coach.id;
          return (
            <motion.button
              key={coach.id}
              ref={(el) => {
                cardRefs.current[coach.id] = el;
              }}
              type="button"
              role="radio"
              aria-checked={isSelected}
              data-testid={`coach-card-${coach.id}`}
              onClick={() => handleChoose(coach.id)}
              whileTap={{ scale: 0.97 }}
              animate={{ scale: isSelected ? 1 : 0.985 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              className={`group snap-center shrink-0 flex flex-col text-left rounded-[22px] overflow-hidden bg-white transition-colors cursor-pointer border-2 ${
                compact ? 'w-[196px] sm:w-[218px]' : 'w-[258px] sm:w-[272px]'
              } ${
                isSelected
                  ? 'border-[#17261C] shadow-md'
                  : 'border-[#E7E5DC] hover:border-[#BDB8A8]'
              }`}
            >
              <div
                className={`relative w-full bg-[#FAF9F5] overflow-hidden flex items-end justify-center pt-2 px-3 ${
                  compact ? 'h-32 sm:h-36' : 'h-56'
                }`}
              >
                <img
                  src={coach.imagePath}
                  alt={coach.name}
                  className="w-full h-full object-contain object-bottom transition-transform duration-300 group-hover:scale-[1.03]"
                />
                {/* Soft bottom fade so shoulder edges blend seamlessly into the card */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-white via-white/90 to-transparent ${
                    compact ? 'h-12' : 'h-20'
                  }`}
                />
                {isSelected && (
                  <motion.span
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                    aria-hidden="true"
                    className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[#17261C] text-[#B5E655] flex items-center justify-center shadow-xs"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                  </motion.span>
                )}
              </div>

              <div
                className={`bg-white flex-1 flex flex-col justify-between ${
                  compact ? 'px-3.5 pb-3 pt-0.5 gap-1.5' : 'px-4 sm:px-5 pb-4 pt-0.5 gap-2.5'
                }`}
              >
                <div>
                  <h3
                    className={`font-display font-bold text-[#17261C] leading-tight ${
                      compact ? 'text-base' : 'text-lg'
                    }`}
                  >
                    {coach.name}
                  </h3>
                  <p className="text-[11px] font-medium text-[#4D6D29] mt-0.5">{coach.roleLabel}</p>
                  <p
                    className={`text-xs text-[#636961] leading-snug mt-1 ${
                      compact ? 'line-clamp-2' : 'line-clamp-3 mt-2 leading-relaxed'
                    }`}
                  >
                    {coach.tagline}
                  </p>
                </div>

                <div className="pt-1.5 border-t border-[#F0EEE6] flex items-center justify-between text-[11px] font-semibold">
                  <span className={isSelected ? 'text-[#17261C]' : 'text-[#848A81]'}>
                    {isSelected ? 'Active coach' : 'Tap to choose'}
                  </span>
                </div>
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
