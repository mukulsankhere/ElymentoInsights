import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Quote } from 'lucide-react';
import { TESTIMONIALS, TestimonialItem } from '../data/elymentoData';

type TestimonialFilter = 'all' | TestimonialItem['productTag'];

const FILTER_OPTIONS: { id: TestimonialFilter; label: string }[] = [
  { id: 'all', label: 'All Partners' },
  { id: 'insights', label: 'Insights' },
  { id: 'onfield', label: 'OnField' },
  { id: 'workflow', label: 'Workflow' },
  { id: 'dms', label: 'DMS' },
];

export const TestimonialsSection: React.FC = () => {
  const [filter, setFilter] = useState<TestimonialFilter>('all');

  const visibleTestimonials =
    filter === 'all'
      ? TESTIMONIALS
      : TESTIMONIALS.filter((item) => item.productTag === filter);

  return (
    <section
      id="testimonials"
      aria-labelledby="testimonials-heading"
      className="py-12 lg:py-16 bg-[#F2F6FE] border-y border-[#DCE7FA]"
    >
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 sm:gap-6">
          <div className="max-w-[660px] min-w-0">
            <h2
              id="testimonials-heading"
              className="font-display font-semibold text-[clamp(1.625rem,3.4vw,2.5rem)] leading-[1.12] tracking-[-0.02em] text-[#091B46] text-balance"
            >
              Trusted by Distribution Leaders Across India
            </h2>
          </div>

          <div
            role="tablist"
            aria-label="Filter partner testimonials by product"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white border border-[#DCE7FA] self-start lg:self-auto max-w-full"
          >
            {FILTER_OPTIONS.map((option) => {
              const isSelected = filter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setFilter(option.id)}
                  className={`min-h-[44px] px-3 py-2 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#091B46] text-white'
                      : 'text-[#4E5E7A] hover:text-[#091B46] hover:bg-[#F2F6FE]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div
          className={`mt-8 grid gap-4 ${
            visibleTestimonials.length === 1
              ? 'grid-cols-1 max-w-[600px]'
              : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {visibleTestimonials.map((item, idx) => (
            <motion.figure
              key={item.id}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.01 }}
              transition={{ duration: 0.3, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
              className="min-w-0 rounded-2xl bg-white border border-[#DCE7FA] shadow-[0_10px_28px_-16px_rgba(9,27,70,0.12)] p-4 sm:p-5 flex flex-col justify-between gap-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <Quote className="w-4 h-4 text-[#2865B0] shrink-0" aria-hidden="true" />
                  <span className="text-[11.5px] font-semibold text-[#091B46] tabular-nums">
                    {item.outcome}
                  </span>
                </div>

                <blockquote className="text-[14px] leading-[1.5] text-[#091B46]">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
              </div>

              <figcaption className="pt-3 border-t border-[#EBF1FD] flex items-center gap-2.5">
                <div
                  aria-hidden="true"
                  className="w-8 h-8 rounded-full bg-[#DCE7FA] text-[#091B46] font-display font-semibold text-[12px] flex items-center justify-center shrink-0"
                >
                  {item.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-semibold text-[#091B46] truncate">
                    {item.author}
                  </div>
                  <div className="text-[11.5px] text-[#5C6B84] truncate">
                    {item.role}, {item.company}
                  </div>
                </div>
              </figcaption>
            </motion.figure>
          ))}
        </div>
      </div>
    </section>
  );
};
