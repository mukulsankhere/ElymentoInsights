import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowUpRight,
  PhoneCall,
  Activity,
  FileSpreadsheet,
} from 'lucide-react';
import { ROLE_ITEMS, RoleItem, DashboardTabId } from '../data/elymentoData';

interface RolesSectionProps {
  onSelectRoleDashboard: (tab: DashboardTabId) => void;
  onOpenDemo: (preselectedProduct?: string) => void;
}

export const RolesSection: React.FC<RolesSectionProps> = ({
  onSelectRoleDashboard,
  onOpenDemo,
}) => {
  const [activeRoleId, setActiveRoleId] = useState<string>('leaders');
  const [expandedRoleDetail, setExpandedRoleDetail] = useState<RoleItem | null>(
    null
  );

  const renderRoleIcon = (type: RoleItem['iconType']) => {
    const cls = 'w-4 h-4 text-[#091B46] shrink-0';
    switch (type) {
      case 'leaders':
        return <PhoneCall aria-hidden="true" className={cls} />;
      case 'sales':
        return <Activity aria-hidden="true" className={cls} />;
      case 'operations':
        return <FileSpreadsheet aria-hidden="true" className={cls} />;
    }
  };

  return (
    <section id="roles" className="scroll-mt-[76px] py-12 lg:py-16 bg-white">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Heading */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.01 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="text-center max-w-[760px] mx-auto"
        >
          <h2 className="font-display font-semibold text-[clamp(1.625rem,3.5vw,2.625rem)] leading-[1.12] tracking-[-0.02em] text-[#091B46] text-balance">
            Built For Every Role That Runs Your Business
          </h2>
        </motion.div>

        {/* 3 Role Cards */}
        <div className="mt-8 sm:mt-12 grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6 items-stretch">
          {ROLE_ITEMS.map((role, idx) => {
            const isActive = activeRoleId === role.id;
            return (
              <motion.div
                key={role.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.01 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                whileHover={{ y: -3 }}
                onMouseEnter={() => setActiveRoleId(role.id)}
                onClick={() => setActiveRoleId(role.id)}
                className={`min-w-0 rounded-[22px] border bg-white overflow-hidden transition-all duration-300 cursor-pointer flex flex-col justify-between ${
                  isActive
                    ? 'border-[#2865B0] ring-1 ring-[#2865B0]/25 shadow-[0_20px_44px_-16px_rgba(9,27,70,0.2)]'
                    : 'border-[#DCE7FA] hover:border-[#AEC7F3]'
                }`}
              >
                <div>
                  {/* Curved Header Band */}
                  <div
                    className="px-5 py-4 flex items-center gap-3 rounded-b-[16px] transition-colors duration-300"
                    style={{ backgroundColor: role.headerBg }}
                  >
                    <span className="w-8 h-8 rounded-full bg-white flex items-center justify-center shrink-0">
                      {renderRoleIcon(role.iconType)}
                    </span>
                    <h3 className="font-display font-semibold text-[17px] sm:text-[18px] leading-snug text-white">
                      {role.title}
                    </h3>
                  </div>

                  {/* Body */}
                  <div className="p-6 sm:p-7 pb-4">
                    <p className="text-[15px] leading-[1.6] text-[#24395E]">
                      {role.description}
                    </p>
                  </div>
                </div>

                <div className="px-6 sm:px-7 pb-6 pt-2">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveRoleId(role.id);
                      setExpandedRoleDetail(
                        expandedRoleDetail?.id === role.id ? null : role
                      );
                    }}
                    className={`group min-h-[44px] max-w-full inline-flex items-center gap-3 pl-5 pr-2 py-2 rounded-full text-[13.5px] font-semibold transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#091B46] hover:bg-[#12346A] text-white shadow-[0_8px_20px_-6px_rgba(9,27,70,0.35)]'
                        : 'border border-[#B9CEF4] text-[#091B46] hover:border-[#091B46]'
                    }`}
                  >
                    <span>
                      {expandedRoleDetail?.id === role.id
                        ? 'Hide Workflow'
                        : 'See How Elymento Works'}
                    </span>
                    <span
                      className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                        isActive
                          ? 'bg-white text-[#091B46]'
                          : 'bg-[#DCE7FA] text-[#091B46]'
                      }`}
                    >
                      <ArrowUpRight aria-hidden="true" className="w-4 h-4 stroke-[2.2]" />
                    </span>
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Role Workflow Breakdown Strip */}
        <AnimatePresence>
          {expandedRoleDetail && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 sm:mt-7 rounded-2xl bg-[#DCE7FA] border border-[#AEC7F3] p-4 sm:p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-5 sm:gap-6"
            >
              <div className="min-w-0">
                <div className="text-[12px] font-semibold uppercase tracking-wider text-[#2865B0]">
                  Daily Workflow · {expandedRoleDetail.title}
                </div>
                <ul className="mt-2.5 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {expandedRoleDetail.outcomes.map((outcome, i) => (
                    <li
                      key={outcome}
                      className="min-w-0 bg-white rounded-xl px-4 py-3 border border-[#C2D4F6] text-[13.5px] text-[#091B46]"
                    >
                      <span className="font-semibold text-[#2865B0] mr-1.5 tabular-nums">
                        0{i + 1}.
                      </span>
                      {outcome}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onSelectRoleDashboard(expandedRoleDetail.recommendedTab);
                    const prefersReducedMotion =
                      typeof window !== 'undefined' &&
                      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
                    document
                      .getElementById('home')
                      ?.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
                  }}
                  className="min-h-[44px] px-5 py-2.5 rounded-full bg-[#091B46] text-white text-[13.5px] font-semibold hover:bg-[#12346A] transition-colors whitespace-nowrap cursor-pointer"
                >
                  Preview Live View
                </button>
                <button
                  type="button"
                  onClick={() => onOpenDemo(expandedRoleDetail.title)}
                  className="min-h-[44px] px-4 py-2.5 rounded-full border border-[#091B46] text-[#091B46] hover:bg-[#091B46] hover:text-white text-[13.5px] font-semibold transition-colors whitespace-nowrap cursor-pointer"
                >
                  Book Role Demo
                </button>
                <button
                  type="button"
                  onClick={() => setExpandedRoleDetail(null)}
                  className="min-h-[44px] px-3 text-[13px] text-[#4E5E7A] hover:text-[#091B46] cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
};
