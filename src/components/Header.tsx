import React, { useState, useRef, useEffect } from 'react';
import { ArrowUpRight, ChevronDown, Menu, X, LogOut, User } from 'lucide-react';
import { motion, AnimatePresence, useScroll, useMotionValueEvent } from 'motion/react';
import { ECOSYSTEM_PRODUCTS } from '../data/elymentoData';
import { ProductPageId } from '../data/productPagesData';
import { BrandLogo } from './BrandLogo';
import type { SignedInUser } from './AuthPage';

export type PageView = 'home' | 'about' | 'pricing' | 'contact' | 'info' | 'product' | 'auth';

interface HeaderProps {
  activePage: PageView;
  activeProductId?: ProductPageId;
  signedInUser: SignedInUser | null;
  onNavigate: (page: PageView) => void;
  onOpenDemo: (preselectedProduct?: string) => void;
  onSelectProductPage: (id: ProductPageId) => void;
  onOpenSignUp: () => void;
  onOpenAccount: () => void;
  onSignOut: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activePage,
  activeProductId,
  signedInUser,
  onNavigate,
  onOpenDemo,
  onSelectProductPage,
  onOpenSignUp,
  onOpenAccount,
  onSignOut,
}) => {
  const [productsOpen, setProductsOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setScrolled(latest > 12);
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setProductsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProductsOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const closeMenusAndRun = (action: () => void) => {
    setProductsOpen(false);
    setMobileMenuOpen(false);
    action();
  };

  const navLinkClass = (isActive: boolean) =>
    `min-h-[44px] inline-flex items-center py-2 px-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 font-sans tracking-[-0.01em] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2865B0] focus-visible:ring-offset-1 ${
      isActive ? 'text-[#091B46] font-semibold' : 'text-[#24395E] font-medium hover:text-[#091B46]'
    }`;

  const primaryNavItems = [
    {
      label: 'Home',
      isActive: activePage === 'home',
      onSelect: () => closeMenusAndRun(() => onNavigate('home')),
    },
    {
      label: 'Pricing',
      isActive: activePage === 'pricing',
      onSelect: () => closeMenusAndRun(() => onNavigate('pricing')),
    },
    {
      label: 'About',
      isActive: activePage === 'about',
      onSelect: () => closeMenusAndRun(() => onNavigate('about')),
    },
    {
      label: 'Contact',
      isActive: activePage === 'contact',
      onSelect: () => closeMenusAndRun(() => onNavigate('contact')),
    },
  ];

  return (
    <header
      className={`sticky top-0 z-40 w-full safe-pt backdrop-blur-md transition-all duration-300 ${
        scrolled
          ? 'bg-white/95 border-b border-slate-200/80 shadow-[0_8px_28px_-14px_rgba(9,27,70,0.12)]'
          : 'bg-white/90 border-b border-slate-100'
      }`}
    >
      <div className="max-w-[1680px] mx-auto px-4 sm:px-6 lg:px-8 xl:px-14 h-[64px] sm:h-[72px] flex items-center justify-between gap-2.5 sm:gap-5 lg:gap-5 xl:gap-8">
        <button
          type="button"
          onClick={() => closeMenusAndRun(() => onNavigate('home'))}
          className="min-h-[44px] flex items-center min-w-0 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#091B46] rounded-lg cursor-pointer"
        >
          <BrandLogo />
        </button>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-4 xl:gap-7 text-[14.5px] xl:text-[15px] font-medium text-[#12346A]">
          <button
            type="button"
            onClick={primaryNavItems[0].onSelect}
            className={navLinkClass(primaryNavItems[0].isActive)}
          >
            {primaryNavItems[0].label}
          </button>

          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setProductsOpen((prev) => !prev)}
              aria-expanded={productsOpen}
              aria-haspopup="menu"
              className={`gap-1.5 ${navLinkClass(
                activePage === 'product' || productsOpen
              )}`}
            >
              <span>Products</span>
              <ChevronDown
                aria-hidden="true"
                className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                  productsOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {productsOpen && (
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute left-1/2 -translate-x-1/2 top-full mt-3 w-[240px] max-w-[calc(100vw-2rem)] max-h-[calc(100dvh-96px)] overflow-y-auto overscroll-contain bg-white rounded-2xl border border-slate-200/80 shadow-[0_18px_42px_-12px_rgba(9,27,70,0.18)] p-2 z-50 space-y-0.5"
                >
                  {ECOSYSTEM_PRODUCTS.map((item) => {
                    const isSelectedProduct =
                      activePage === 'product' && activeProductId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="menuitem"
                        onClick={() =>
                          closeMenusAndRun(() =>
                            onSelectProductPage(item.id as ProductPageId)
                          )
                        }
                        className={`w-full min-h-[44px] text-left px-3.5 py-2.5 rounded-xl transition-colors flex items-center justify-between gap-3 group cursor-pointer ${
                          isSelectedProduct
                            ? 'bg-[#DCE7FA]/65'
                            : 'hover:bg-[#F2F6FE]'
                        }`}
                      >
                        <span className="text-[14px] font-semibold text-[#091B46]">
                          {item.title}
                        </span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className={`w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${
                            isSelectedProduct
                              ? 'text-[#091B46]'
                              : 'text-slate-400 group-hover:text-[#091B46]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {primaryNavItems.slice(1).map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onSelect}
              className={navLinkClass(item.isActive)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Auth & CTA Controls */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          {signedInUser ? (
            <>
              <button
                type="button"
                onClick={() => closeMenusAndRun(onOpenAccount)}
                title={`${signedInUser.fullName} (${signedInUser.email})`}
                className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#AEC7F3] bg-[#DCE7FA]/60 text-[#091B46] hover:bg-[#DCE7FA] text-[13.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-[120px] truncate">{signedInUser.fullName}</span>
              </button>

              <button
                type="button"
                onClick={() => closeMenusAndRun(onSignOut)}
                className="hidden sm:inline-flex min-h-[44px] items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#091B46] text-[#091B46] hover:bg-[#091B46] hover:text-white text-[13.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => closeMenusAndRun(onOpenSignUp)}
                className="hidden sm:inline-flex min-h-[44px] items-center px-4 py-2 rounded-full border border-[#091B46] text-[#091B46] hover:bg-[#091B46] hover:text-white text-[13.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Sign up
              </button>

              <button
                type="button"
                onClick={() => onOpenDemo()}
                className="group hidden sm:inline-flex min-h-[44px] items-center gap-2.5 pl-4 pr-1.5 py-1.5 rounded-full bg-[#091B46] hover:bg-[#12346A] text-white text-[13.5px] font-semibold transition-all duration-200 shadow-[0_8px_20px_-6px_rgba(9,27,70,0.45)] hover:shadow-[0_10px_24px_-4px_rgba(9,27,70,0.55)] active:scale-[0.98] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#091B46]"
              >
                <span>Book a Demo</span>
                <span className="w-7 h-7 rounded-full bg-white text-[#091B46] flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  <ArrowUpRight aria-hidden="true" className="w-4 h-4 stroke-[2.2]" />
                </span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="lg:hidden w-11 h-11 rounded-xl border border-slate-200 flex items-center justify-center text-[#091B46] hover:bg-slate-50 cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? (
              <X aria-hidden="true" className="w-5 h-5 shrink-0" />
            ) : (
              <Menu aria-hidden="true" className="w-5 h-5 shrink-0" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden border-t border-slate-100 bg-white overflow-y-auto max-h-[calc(100dvh-68px)] sm:max-h-[calc(100dvh-72px)] dvh-drawer-panel safe-pb overscroll-contain"
          >
            <div className="px-4 sm:px-5 py-4 space-y-2">
              <button
                type="button"
                onClick={primaryNavItems[0].onSelect}
                className="flex items-center w-full min-h-[44px] text-left py-2 text-[15px] font-medium text-[#091B46]"
              >
                {primaryNavItems[0].label}
              </button>

              <div className="space-y-1 pl-3 border-l border-slate-200 py-1">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Products
                </div>
                {ECOSYSTEM_PRODUCTS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      closeMenusAndRun(() =>
                        onSelectProductPage(item.id as ProductPageId)
                      )
                    }
                    className="flex items-center w-full min-h-[44px] text-left py-2 text-[14px] text-slate-700 hover:text-[#091B46]"
                  >
                    {item.title}
                  </button>
                ))}
              </div>

              {primaryNavItems.slice(1).map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={item.onSelect}
                  className="flex items-center w-full min-h-[44px] text-left py-2 text-[15px] font-medium text-[#091B46]"
                >
                  {item.label}
                </button>
              ))}

              {signedInUser ? (
                <div className="grid grid-cols-1 min-[360px]:grid-cols-2 gap-2.5 pt-2 sm:hidden">
                  <button
                    type="button"
                    onClick={() => closeMenusAndRun(onOpenAccount)}
                    className="w-full min-h-[44px] py-2.5 px-3 rounded-full border border-[#AEC7F3] bg-[#DCE7FA]/60 text-[#091B46] text-[13.5px] font-semibold truncate cursor-pointer"
                  >
                    {signedInUser.fullName}
                  </button>
                  <button
                    type="button"
                    onClick={() => closeMenusAndRun(onSignOut)}
                    className="w-full min-h-[44px] py-2.5 px-3 rounded-full border border-[#091B46] text-[#091B46] text-[13.5px] font-semibold cursor-pointer"
                  >
                    Sign out
                  </button>
                </div>
              ) : (
                <div className="space-y-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => closeMenusAndRun(onOpenSignUp)}
                    className="w-full min-h-[44px] py-2.5 rounded-full border border-[#091B46] text-[#091B46] text-[14px] font-semibold cursor-pointer sm:hidden"
                  >
                    Sign up
                  </button>

                  <button
                    type="button"
                    onClick={() => closeMenusAndRun(() => onOpenDemo())}
                    className="w-full min-h-[44px] flex items-center justify-center gap-2 py-3 rounded-full bg-[#091B46] text-white text-[14px] font-semibold cursor-pointer"
                  >
                    <span>Book a Demo</span>
                    <ArrowUpRight aria-hidden="true" className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
