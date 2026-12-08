import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Search, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { ALL_SUPPORTED_ERPS, ErpCategory } from '../data/elymentoData';
import { ErpFilterKey } from '../lib/dashboardMetrics';

interface ErpDirectoryModalProps {
  isOpen: boolean;
  activeErpFilter: ErpFilterKey;
  isSignedIn?: boolean;
  onClose: () => void;
  onSelectPreviewFilter: (filter: ErpFilterKey) => void;
  onRequestConnector: () => void;
}

const CATEGORY_TABS: ('All' | ErpCategory)[] = [
  'All',
  'Accounting & GST',
  'Enterprise ERP',
  'Distribution & Billing',
  'Cloud & D2C',
];

export const ErpDirectoryModal: React.FC<ErpDirectoryModalProps> = ({
  isOpen,
  activeErpFilter,
  isSignedIn = false,
  onClose,
  onSelectPreviewFilter,
  onRequestConnector,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ErpCategory>('All');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';

    setSearchQuery('');
    setSelectedCategory('All');
    const timer = window.setTimeout(() => searchInputRef.current?.focus(), 60);
    return () => {
      window.clearTimeout(timer);
      document.documentElement.style.overflow = prevOverflow;
      if (previousFocusRef.current && typeof previousFocusRef.current.focus === 'function') {
        previousFocusRef.current.focus();
      }
    };
  }, [isOpen]);

  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  const filteredErps = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return ALL_SUPPORTED_ERPS.filter((erp) => {
      const matchesCategory = selectedCategory === 'All' || erp.category === selectedCategory;
      const matchesQuery =
        !query ||
        erp.name.toLowerCase().includes(query) ||
        erp.category.toLowerCase().includes(query) ||
        erp.syncMode.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [searchQuery, selectedCategory]);

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center safe-p-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="erp-directory-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#091B46]/65 backdrop-blur-xs"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[780px] max-h-[calc(100dvh-2rem)] dvh-modal-panel flex flex-col bg-white rounded-3xl border border-[#C2D4F6] shadow-[0_28px_64px_-16px_rgba(9,27,70,0.32)] overflow-hidden"
          >
            {/* Header */}
            <div className="px-4 sm:px-6 pt-5 sm:pt-6 pb-3.5 sm:pb-4 border-b border-[#E5EEFD] flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2
                  id="erp-directory-title"
                  className="font-display font-semibold text-[clamp(1.25rem,2.8vw,1.5625rem)] leading-tight text-[#091B46]"
                >
                  All Supported ERPs &amp; Accounting Systems
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close ERP directory"
                className="w-11 h-11 rounded-full bg-[#F1F5FD] hover:bg-[#DCE7FA] text-[#091B46] flex items-center justify-center transition-colors shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#091B46]"
              >
                <X aria-hidden="true" className="w-4 h-4 shrink-0" />
              </button>
            </div>

            {/* Search & Category Controls */}
            <div className="px-4 sm:px-6 py-3 sm:py-3.5 bg-[#F8FAFF] border-b border-[#E5EEFD] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 min-w-0">
                  <Search
                    aria-hidden="true"
                    className="w-4 h-4 text-[#5C6B84] absolute left-3.5 top-1/2 -translate-y-1/2 shrink-0"
                  />
                  <input
                    ref={searchInputRef}
                    type="search"
                    enterKeyHint="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search ERP (e.g. Tally, SAP, Marg, NetSuite, Odoo...)"
                    aria-label="Search supported ERPs"
                    className="w-full min-h-[44px] h-11 pl-10 pr-3.5 rounded-xl bg-white border border-[#C2D4F6] text-base sm:text-[13.5px] text-[#091B46] placeholder:text-[#6B7B96] focus:outline-none focus:border-[#2865B0] focus-visible:ring-2 focus-visible:ring-[#2865B0]/30"
                  />
                </div>
                <div className="text-[12px] font-medium text-[#4C5E7D] tabular-nums shrink-0">
                  Showing {filteredErps.length} of {ALL_SUPPORTED_ERPS.length} ERPs
                </div>
              </div>

              <div className="flex items-center flex-wrap gap-1.5" role="group" aria-label="Filter ERPs by category">
                {CATEGORY_TABS.map((category) => {
                  const isActive = selectedCategory === category;
                  return (
                    <button
                      key={category}
                      type="button"
                      onClick={() => setSelectedCategory(category)}
                      aria-pressed={isActive}
                      className={`min-h-[44px] px-3.5 py-2 rounded-lg text-[12px] font-medium transition-colors whitespace-nowrap cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#091B46] ${
                        isActive
                          ? 'bg-[#091B46] text-white'
                          : 'bg-white text-[#24395E] border border-[#DCE7FA] hover:border-[#2865B0]'
                      }`}
                    >
                      {category}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* ERP Directory Grid */}
            <div className="p-4 sm:p-6 overflow-y-auto overscroll-contain flex-1 min-h-0">
              {filteredErps.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <p className="text-[15px] font-semibold text-[#091B46] break-words">
                    No matching ERP found for &ldquo;{searchQuery}&rdquo;
                  </p>
                  <p className="text-[13px] text-[#4C5E7D]">
                    We also connect custom SQL databases, legacy billing servers, and REST endpoints.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredErps.map((erp) => {
                    const isPreviewable = Boolean(erp.previewFilter);
                    const isCurrentlyFiltered =
                      erp.previewFilter !== undefined && activeErpFilter === erp.previewFilter;
                    return (
                      <div
                        key={erp.id}
                        className={`min-w-0 rounded-2xl border p-3.5 transition-colors flex flex-col justify-between gap-2 ${
                          isCurrentlyFiltered
                            ? 'bg-[#EDF3FE] border-[#2865B0]'
                            : 'bg-white border-[#DCE7FA] hover:border-[#8DB2EC]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="text-[14px] font-semibold text-[#091B46] leading-snug break-words">
                              {erp.name}
                            </div>
                            <CheckCircle2
                              aria-hidden="true"
                              className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5"
                            />
                          </div>
                          <div className="text-[11.5px] text-[#5C6B84] mt-1">
                            {erp.category} · {erp.syncMode}
                          </div>
                        </div>

                        {isPreviewable && erp.previewFilter && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelectPreviewFilter(
                                isCurrentlyFiltered ? 'all' : erp.previewFilter!
                              );
                              onClose();
                            }}
                            className="min-h-[44px] self-start py-1.5 text-[11.5px] font-semibold text-[#2865B0] hover:text-[#091B46] inline-flex items-center gap-1 cursor-pointer focus:outline-none focus-visible:underline"
                          >
                            <span>
                              {isCurrentlyFiltered ? 'Reset console filter' : 'Preview in console'}
                            </span>
                            <ArrowUpRight aria-hidden="true" className="w-3 h-3 shrink-0" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-[#F8FAFF] border-t border-[#E5EEFD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-[12.5px] text-[#4C5E7D] min-w-0">
                Multi-company Tally &amp; mixed branch ERP consolidation supported out of the box.
              </p>
              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {!isSignedIn && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onRequestConnector();
                    }}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#091B46] hover:bg-[#12346A] text-white text-[12.5px] font-semibold transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#091B46]"
                  >
                    <span>Request ERP Connector</span>
                    <ArrowUpRight aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-4 py-2 rounded-full border border-[#C2D4F6] bg-white hover:bg-[#EDF3FE] text-[#091B46] text-[12.5px] font-semibold transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#091B46]"
                >
                  Done
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
