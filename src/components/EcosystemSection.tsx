import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  BarChart3,
  MapPin,
  Workflow,
  Store,
} from 'lucide-react';
import { ECOSYSTEM_PRODUCTS, EcosystemProduct } from '../data/elymentoData';
import { ProductPageId } from '../data/productPagesData';

interface EcosystemSectionProps {
  onOpenProductPage: (productId: ProductPageId) => void;
}

export const EcosystemSection: React.FC<EcosystemSectionProps> = ({
  onOpenProductPage,
}) => {
  const [hoveredId, setHoveredId] = useState<string>('onfield');

  const renderIcon = (
    type: EcosystemProduct['iconType'],
    isHovered: boolean
  ) => {
    const iconClass = `w-5 h-5 ${
      isHovered ? 'text-[#091B46]' : 'text-[#091B46]'
    }`;
    return (
      <>
        {type === 'insights' && <BarChart3 className={iconClass} />}
        {type === 'onfield' && <MapPin className={iconClass} />}
        {type === 'workflow' && <Workflow className={iconClass} />}
        {type === 'dms' && <Store className={iconClass} />}
      </>
    );
  };

  return (
    <section id="ecosystem" className="scroll-mt-[76px] py-14 lg:py-16 bg-white">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8">
        {/* Section Heading */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-[700px] mx-auto"
        >
          <span className="inline-block text-[12.5px] font-semibold tracking-[0.16em] uppercase text-[#2865B0] mb-2.5">
            ELYMENTO ECOSYSTEM
          </span>
          <h2 className="font-display font-semibold text-[34px] sm:text-[44px] leading-[1.12] tracking-[-0.02em] text-[#091B46] text-balance">
            Complete Business Visibility.
          </h2>
          <p className="text-[15.5px] leading-[1.65] text-[#5C6B84] mt-4">
            Bring reporting, field execution, workflows and distributor
            operations into one connected ecosystem, so your teams can see what
            matters, act faster and stay in control.
          </p>
        </motion.div>

        {/* 4 Expandable Product Cards */}
        <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 items-stretch">
          {ECOSYSTEM_PRODUCTS.map((product, idx) => {
            const isHovered = hoveredId === product.id;
            return (
              <motion.div
                key={product.id}
                role="button"
                tabIndex={0}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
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
                className={`rounded-2xl border transition-all duration-300 cursor-pointer flex flex-col justify-between p-6 min-h-[268px] ${
                  isHovered
                    ? 'bg-[#DCE7FA]/65 border-[#2865B0] shadow-[0_20px_48px_-16px_rgba(9,27,70,0.18)] -translate-y-1'
                    : 'bg-[#F2F6FE] border-[#C2D4F6] hover:border-[#2865B0]'
                }`}
              >
                <div>
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                      isHovered
                        ? 'bg-white border border-[#B9CEF4]'
                        : 'bg-[#DCE7FA]'
                    }`}
                  >
                    {renderIcon(product.iconType, isHovered)}
                  </div>

                  <h3 className="font-display font-semibold text-[21px] leading-snug text-[#091B46] mt-5">
                    {product.title}
                  </h3>

                  <p className="text-[14px] leading-[1.6] text-[#4E5E7A] mt-2">
                    {product.description}
                  </p>
                </div>

                <div className="mt-6 pt-3 flex items-center justify-between">
                  <span className="text-[12px] font-semibold text-[#2865B0] tabular-nums">
                    {product.metricValue}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1.5 text-[13px] font-semibold transition-all duration-200 ${
                      isHovered
                        ? 'text-[#091B46] translate-x-0 opacity-100'
                        : 'text-[#2865B0] opacity-80'
                    }`}
                  >
                    <span>Explore more</span>
                    <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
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
