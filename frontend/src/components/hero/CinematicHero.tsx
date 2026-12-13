import React, { useEffect } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { ArrowRight, MapPin } from 'lucide-react';
import onionHero from '@/assets/onion-hero.jpg';
import tomatoHero from '@/assets/tomato-hero.jpg';
import { GlassButton } from '@/components/ui/glass';
import { Commodity, Market, NavPageId } from '@/types/market';

interface CinematicHeroProps {
  commodity: Commodity;
  market: Market;
  source: string;
  onNavigate: (page: NavPageId) => void;
}

const EASE_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const CinematicHero: React.FC<CinematicHeroProps> = ({
  commodity,
  market,
  source,
  onNavigate,
}) => {
  const prefersReduced = useReducedMotion();

  // Preload crop photography to prevent flashes on switch
  useEffect(() => {
    const img1 = new Image();
    img1.src = tomatoHero;
    const img2 = new Image();
    img2.src = onionHero;
  }, []);

  // Mouse-based parallax without React state updates
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const springX = useSpring(rawX, { stiffness: 120, damping: 24 });
  const springY = useSpring(rawY, { stiffness: 120, damping: 24 });
  const bgX = useTransform(springX, [-1, 1], [-8, 8]);
  const bgY = useTransform(springY, [-1, 1], [-6, 6]);
  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReduced || window.innerWidth < 1024) return;
    const rect = e.currentTarget.getBoundingClientRect();
    rawX.set(((e.clientX - rect.left) / rect.width) * 2 - 1);
    rawY.set(((e.clientY - rect.top) / rect.height) * 2 - 1);
  };

  const handleMouseLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const heroImage = commodity === 'Tomato' ? tomatoHero : onionHero;

  return (
    <motion.section
      aria-label="AgriPulse AI market overview hero"
      initial={prefersReduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: EASE_SMOOTH }}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative  w-full overflow-hidden rounded-[28px] border border-white/75 bg-[#FFF8ED] shadow-[0_14px_40px_rgba(23,77,53,0.08)] sm:rounded-[34px] "
    >
      {/* Layer 1: Full-width Continuous Agricultural Photography */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={commodity}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, scale: 1.02 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={prefersReduced ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: 0.5, ease: EASE_SMOOTH }}
            style={prefersReduced ? undefined : { x: bgX, y: bgY }}
            className="h-full w-full"
          >
            <motion.img
              src={heroImage}
              alt={
                commodity === 'Tomato'
                  ? 'Fresh ripe red tomatoes on sunlit green vines'
                  : 'Freshly harvested purple onions in warm morning light'
              }
              animate={
                prefersReduced ? undefined : { scale: [1, 1.035, 1] }
              }
              transition={{
                duration: 22,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="h-full w-full object-cover object-[75%_45%] md:object-[82%_50%]"
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Layer 2: Warm Sunrise Atmospheric Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-[28%] h-72 w-72 rounded-full bg-[#FFE2AD]/55 blur-3xl"
      />

      {/* Layer 3: Layered Cream Gradient Mask (no straight vertical boundary) */}
      <div
        aria-hidden="true"
        className="hero-cream-fade-mobile md:hero-cream-fade-desktop pointer-events-none absolute inset-0"
      />

      {/* Layer 4: Subtle Floating Sunlight Particles */}
      {!prefersReduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden md:block"
        >
          {[
            { left: '54%', top: '22%', delay: 0 },
            { left: '68%', top: '16%', delay: 1.2 },
            { left: '84%', top: '34%', delay: 0.6 },
            { left: '62%', top: '62%', delay: 1.9 },
          ].map((dot, i) => (
            <motion.span
              key={i}
              style={{ left: dot.left, top: dot.top }}
              animate={{ y: [-5, 5, -5], opacity: [0.35, 0.85, 0.35] }}
              transition={{
                duration: 5.5 + i,
                delay: dot.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute h-1.5 w-1.5 rounded-full bg-[#FFE2AD] shadow-[0_0_8px_rgba(244,163,64,0.8)]"
            />
          ))}
        </div>
      )}

      <div className="relative z-10 flex min-h-[178px] items-center p-5 sm:p-7">
        <div className="max-w-xl">
          <motion.p key={source} initial={prefersReduced ? false : {opacity:0,y:6}}
            animate={{opacity:1,y:0}} transition={{duration:0.4,ease:EASE_SMOOTH}}
            className="mb-2 text-xs font-semibold text-[#72501b]">{source}</motion.p>
          <motion.h2 key={commodity + market}
            initial={prefersReduced ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.2, ease: EASE_SMOOTH }}
            className="mt-0.5 font-bold tracking-tight text-[#192C22] leading-[1.15]"
            style={{ fontSize: 'clamp(1.55rem, 2.6vw, 2.35rem)' }}
          >
            {commodity} <span className="font-medium text-[#466b47]">in {market}</span>
          </motion.h2>

          <motion.div
            initial={prefersReduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.32, ease: EASE_SMOOTH }}
            className="mt-5 flex flex-wrap items-center gap-3"
          >
            <GlassButton
              variant="dark-green"
              onClick={() => onNavigate('price-forecasting')}
              className="group"
            >
              <span>Explore Forecast</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#FFE2AD] transition-transform group-hover:translate-x-1" />
            </GlassButton>

            <GlassButton
              variant="light"
              onClick={() => onNavigate('market-recommendation')}
              className="text-[#192C22]"
            >
              <MapPin className="h-3.5 w-3.5 text-[#B87520]" />
              <span>Compare Markets</span>
            </GlassButton>
          </motion.div>
        </div>

      </div>
    </motion.section>
  );
};
