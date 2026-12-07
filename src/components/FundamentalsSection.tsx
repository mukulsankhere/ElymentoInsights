import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import {
  Sparkles,
  Eye,
  BarChart3,
  Settings,
  Bell,
  ChevronRight,
} from 'lucide-react';
import {
  FUNDAMENTAL_PILLARS,
  FundamentalCardSignal,
} from '../data/elymentoData';

export const FundamentalsSection: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const [activePillarId, setActivePillarId] = useState<
    'growth' | 'capital' | 'control'
  >('control');
  const [activeSignalIdx, setActiveSignalIdx] = useState<number>(0);
  const [isPaused, setIsPaused] = useState<boolean>(false);

  const activePillar =
    FUNDAMENTAL_PILLARS.find((p) => p.id === activePillarId) ||
    FUNDAMENTAL_PILLARS[2];

  useEffect(() => {
    setActiveSignalIdx(0);
  }, [activePillarId]);

  useEffect(() => {
    if (isPaused) return;
    const timer = window.setInterval(() => {
      setActiveSignalIdx((prev) => (prev + 1) % 4);
    }, 2400);
    return () => window.clearInterval(timer);
  }, [isPaused, activePillarId]);

  const renderAnimatedIcon = (
    type: FundamentalCardSignal['iconType'],
    isFocused: boolean
  ) => {
    const cls = `w-5 h-5 shrink-0 ${isFocused ? 'text-white' : 'text-[#091B46]'}`;
    switch (type) {
      case 'eye':
        return (
          <motion.div
            animate={
              isFocused ? { scale: [1, 1.18, 0.95, 1.12, 1] } : { scale: 1 }
            }
            transition={{ duration: 1.4, ease: 'easeInOut' }}
          >
            <Eye aria-hidden="true" className={cls} />
          </motion.div>
        );
      case 'chart':
        return (
          <motion.div
            animate={isFocused ? { y: [0, -3, 0, -2, 0] } : { y: 0 }}
            transition={{ duration: 1.1, ease: 'easeInOut' }}
          >
            <BarChart3 aria-hidden="true" className={cls} />
          </motion.div>
        );
      case 'gear':
        return (
          <motion.div
            animate={{ rotate: isFocused ? 180 : 0 }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <Settings aria-hidden="true" className={cls} />
          </motion.div>
        );
      case 'bell':
        return (
          <motion.div
            animate={
              isFocused
                ? { rotate: [0, -14, 14, -10, 10, 0] }
                : { rotate: 0 }
            }
            transition={{ duration: 0.9, ease: 'easeInOut' }}
          >
            <Bell aria-hidden="true" className={cls} />
          </motion.div>
        );
    }
  };

  const floatWaves = [
    { x: [6, 16, 6, -4, 6], y: [0, -3, 0, 2, 0], duration: 7.5 },
    { x: [16, 6, 16, 24, 16], y: [0, 2, 0, -3, 0], duration: 8.2 },
    { x: [0, 10, 0, -6, 0], y: [0, -2.5, 0, 2.5, 0], duration: 7.8 },
    { x: [-14, -4, -14, -22, -14], y: [0, 3, 0, -2, 0], duration: 8.5 },
  ];

  return (
    <section id="fundamentals" className="scroll-mt-[76px] py-12 lg:py-16 bg-white">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
          {/* LEFT: Visual Staggered Floating Signal Cards Panel */}
          <div className="lg:col-span-6 min-w-0">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.01 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              onMouseEnter={() => setIsPaused(true)}
              onMouseLeave={() => setIsPaused(false)}
              onFocus={() => setIsPaused(true)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setIsPaused(false);
                }
              }}
              className="rounded-[24px] sm:rounded-[28px] bg-white border border-[#DCE7FA] shadow-[0_22px_54px_-18px_rgba(9,27,70,0.12)] p-4 sm:p-7"
            >
              {/* Card Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Sparkles aria-hidden="true" className="w-5 h-5 text-[#091B46] fill-[#091B46] shrink-0" />
                  <h3 className="font-display font-semibold text-[20px] sm:text-[22px] text-[#091B46]">
                    {activePillar.panelTitle}
                  </h3>
                </div>

                {/* Equalizer Bars */}
                <div
                  className="flex items-center gap-[3px] h-4"
                  aria-hidden="true"
                >
                  {[0.45, 0.9, 0.6, 0.85, 0.5].map((base, i) => (
                    <motion.span
                      key={i}
                      className="w-[2px] rounded-full bg-[#2865B0]"
                      animate={
                        prefersReducedMotion
                          ? { scaleY: base }
                          : { scaleY: [base, 1, base * 0.6, 0.95, base] }
                      }
                      transition={{
                        duration: 1.4 + i * 0.18,
                        repeat: prefersReducedMotion ? 0 : Infinity,
                        ease: 'easeInOut',
                      }}
                      style={{ height: '14px', transformOrigin: 'center' }}
                    />
                  ))}
                </div>
              </div>

              {/* Inner Lavender-Ice Canvas */}
              <div className="rounded-2xl sm:rounded-3xl bg-gradient-to-b from-[#EBF1FD] via-[#DCE7FA] to-[#CDDCF8] p-4 sm:p-7 overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activePillar.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-3 sm:space-y-4 max-w-[360px] sm:max-w-[390px] mx-auto px-5 sm:px-7"
                  >
                    {activePillar.cards.map((card, idx) => {
                      const wave = floatWaves[idx] || floatWaves[0];
                      const isFocused = activeSignalIdx === idx;
                      return (
                        <motion.div
                          key={card.title}
                          initial={{ opacity: 0, y: 16 }}
                          animate={{
                            opacity: 1,
                            x: prefersReducedMotion ? 0 : wave.x,
                            y: prefersReducedMotion ? 0 : wave.y,
                            scale: isFocused ? 1.02 : 1,
                          }}
                          transition={{
                            opacity: { duration: 0.36, delay: idx * 0.07 },
                            scale: { duration: 0.35, ease: [0.16, 1, 0.3, 1] },
                            x: prefersReducedMotion
                              ? { duration: 0 }
                              : {
                                  duration: wave.duration,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                },
                            y: prefersReducedMotion
                              ? { duration: 0 }
                              : {
                                  duration: wave.duration * 0.85,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                },
                          }}
                          onMouseEnter={() => setActiveSignalIdx(idx)}
                          onClick={() => setActiveSignalIdx(idx)}
                          role="button"
                          tabIndex={0}
                          aria-pressed={isFocused}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setActiveSignalIdx(idx);
                            }
                          }}
                          className={`bg-white rounded-2xl border px-4 sm:px-5 py-3.5 sm:py-4 flex items-center justify-between gap-3 sm:gap-4 transition-colors duration-300 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2865B0] ${
                            isFocused
                              ? 'border-[#2865B0] shadow-[0_14px_34px_-10px_rgba(9,27,70,0.18)]'
                              : 'border-[#DCE7FA] shadow-[0_10px_28px_-10px_rgba(9,27,70,0.1)]'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[14.5px] sm:text-[15.5px] font-semibold text-[#091B46] leading-snug">
                              {card.title}
                            </div>
                            <div className="text-[12px] sm:text-[12.5px] text-[#5C6B84] mt-0.5 leading-snug">
                              {card.subtitle}
                            </div>
                          </div>
                          <div
                            className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors duration-300 ${
                              isFocused ? 'bg-[#091B46]' : 'bg-[#DCE7FA]'
                            }`}
                          >
                            {renderAnimatedIcon(card.iconType, isFocused)}
                          </div>
                        </motion.div>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>
            </motion.div>
          </div>

          {/* RIGHT: Clean Architectural Business Fundamentals Accordion */}
          <div className="lg:col-span-6 min-w-0">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.01 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              <h2 className="font-display font-semibold text-[clamp(1.625rem,3.5vw,2.625rem)] leading-[1.12] tracking-[-0.02em] text-[#091B46] text-balance">
                Built Around Business Fundamentals
              </h2>

              <div className="mt-7 sm:mt-10 divide-y divide-[#DCE7FA] border-y border-[#DCE7FA]">
                {FUNDAMENTAL_PILLARS.map((pillar) => {
                  const isOpen = activePillarId === pillar.id;
                  return (
                    <div
                      key={pillar.id}
                      className={`py-4 sm:py-5 px-3 sm:px-4 transition-colors duration-200 ${
                        isOpen ? 'bg-[#F2F6FE]' : 'bg-white'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActivePillarId(pillar.id)}
                        aria-expanded={isOpen}
                        className="w-full min-h-[44px] text-left flex items-center justify-between gap-4 group cursor-pointer rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2865B0]"
                      >
                        <span
                          className={`min-w-0 font-display font-semibold text-[19px] sm:text-[22px] transition-colors ${
                            isOpen
                              ? 'text-[#091B46]'
                              : 'text-[#12346A] group-hover:text-[#091B46]'
                          }`}
                        >
                          {pillar.title}
                        </span>
                        <ChevronRight
                          aria-hidden="true"
                          className={`w-5 h-5 shrink-0 transition-transform duration-200 ${
                            isOpen
                              ? 'rotate-90 text-[#091B46]'
                              : 'text-[#8FB3EA] group-hover:text-[#091B46]'
                          }`}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{
                              duration: 0.24,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="overflow-hidden"
                          >
                            <p className="text-[15.5px] leading-[1.6] text-[#4E5E7A] pt-3 pr-4">
                              {pillar.description}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
};
