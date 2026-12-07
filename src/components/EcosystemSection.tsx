import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowUpRight, BarChart3, MapPin, Workflow, Store } from 'lucide-react';
import { ECOSYSTEM_PRODUCTS, EcosystemProduct } from '../data/elymentoData';
import { ProductPageId } from '../data/productPagesData';

interface EcosystemSectionProps {
  onOpenProductPage: (productId: ProductPageId) => void;
}

const PRODUCT_ICONS: Record<EcosystemProduct['iconType'], typeof BarChart3> = {
  insights: BarChart3,
  onfield: MapPin,
  workflow: Workflow,
  dms: Store,
};

export const EcosystemSection: React.FC<EcosystemSectionProps> = ({
  onOpenProductPage,
}) => {
  const [hoveredId, setHoveredId] = useState<string>('onfield');

  return (
    <section id="ecosystem" className="scroll-mt-[76px] py-12 lg:py-16 bg-white">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.01 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-[700px] mx-auto"
        >
          <h2 className="font-display font-semibold text-[clamp(1.625rem,3.6vw,2.75rem)] leading-[1.12] tracking-[-0.02em] text-[#091B46] text-balance">
            Complete Business Visibility.
          </h2>
        </motion.div>

        <div className="mt-8 sm:mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 items-stretch">
          {ECOSYSTEM_PRODUCTS.map((product, idx) => {
            const isHovered = hoveredId === product.id;
            const Icon = PRODUCT_ICONS[product.iconType];
            return (
              <motion.div
                key={product.id}
                role="button"
                tabIndex={0}
                aria-label={`Explore ${product.title}`}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.01 }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
                onMouseEnter={() => setHoveredId(product.id)}
                onFocus={() => setHoveredId(product.id)}
                onClick={() => onOpenProductPage(product.id as ProductPageId)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenProductPage(product.id as ProductPageId);
                  }
                }}
                className={`@container min-w-0 rounded-2xl border transition-all duration-300 cursor-pointer flex flex-col justify-between p-5 sm:p-6 sm:min-h-[248px] lg:min-h-[268px] ${
                  isHovered
                    ? 'bg-[#DCE7FA]/65 border-[#2865B0] shadow-[0_20px_48px_-16px_rgba(9,27,70,0.18)] -translate-y-1'
                    : 'bg-[#F2F6FE] border-[#C2D4F6] hover:border-[#2865B0]'
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                      isHovered ? 'bg-white border border-[#B9CEF4]' : 'bg-[#DCE7FA]'
                    }`}
                  >
                    <Icon aria-hidden="true" className="w-5 h-5 text-[#091B46] shrink-0" />
                  </div>

                  <h3 className="font-display font-semibold text-[21px] leading-snug text-[#091B46] mt-5">
                    {product.title}
                  </h3>

                  <p className="text-[14px] leading-[1.6] text-[#4E5E7A] mt-2">
                    {product.description}
                  </p>
                </div>

                <div className="mt-6 pt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold text-[#2865B0] tabular-nums">
                    {product.metricValue}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 text-[13px] font-semibold transition-all duration-200 whitespace-nowrap ${
                      isHovered ? 'text-[#091B46] opacity-100' : 'text-[#2865B0] opacity-80'
                    }`}
                  >
                    <span>Explore more</span>
                    <ArrowUpRight aria-hidden="true" className="w-4 h-4 stroke-[2.2] shrink-0" />
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
