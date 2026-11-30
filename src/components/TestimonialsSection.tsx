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
      className="py-14 lg:py-16 bg-[#F2F6FE] border-y border-[#DCE7FA]"
    >
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-[660px]">
            <span className="inline-block text-[12px] font-semibold tracking-[0.16em] uppercase text-[#2865B0] mb-2">
              PARTNER STORIES
            </span>
            <h2
              id="testimonials-heading"
              className="font-display font-semibold text-[32px] sm:text-[40px] leading-[1.12] tracking-[-0.02em] text-[#091B46] text-balance"
            >
              Trusted by Distribution Leaders Across India
            </h2>
            <p className="text-[15px] leading-[1.6] text-[#4E5E7A] mt-3">
              See how finance, sales, and channel teams replace spreadsheet guesswork
              with daily ERP visibility.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter partner testimonials by product"
            className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-white border border-[#DCE7FA] self-start lg:self-auto"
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
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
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
          className={`mt-10 grid gap-5 ${
            visibleTestimonials.length === 1
              ? 'grid-cols-1 max-w-[720px]'
              : 'grid-cols-1 md:grid-cols-2'
          }`}
        >
          {visibleTestimonials.map((item, idx) => (
            <motion.figure
              key={item.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.35, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl bg-white border border-[#DCE7FA] shadow-[0_14px_34px_-18px_rgba(9,27,70,0.12)] p-6 sm:p-7 flex flex-col justify-between gap-6"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <Quote className="w-5 h-5 text-[#2865B0] shrink-0" aria-hidden="true" />
                  <div className="text-[12px] font-medium text-[#5C6B84] flex items-center gap-1.5 tabular-nums truncate">
                    <span className="font-semibold text-[#091B46]">{item.outcome}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.erp}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.productLabel}</span>
                  </div>
                </div>

                <blockquote className="text-[15.5px] leading-[1.65] text-[#091B46]">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
              </div>

              <figcaption className="pt-4 border-t border-[#EBF1FD] flex items-center gap-3.5">
                <div
                  aria-hidden="true"
                  className="w-10 h-10 rounded-full bg-[#DCE7FA] text-[#091B46] font-display font-semibold text-[13.5px] flex items-center justify-center shrink-0"
                >
                  {item.initials}
                </div>
                <div className="min-w-0">
                  <div className="text-[14.5px] font-semibold text-[#091B46] truncate">
                    {item.author}
                  </div>
                  <div className="text-[12.5px] text-[#5C6B84] truncate">
                    {item.role}, {item.company} · {item.city}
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
