/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
import { Header, PageView } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ClientStrip } from './components/ClientStrip';
import { EcosystemSection } from './components/EcosystemSection';
import { RolesSection } from './components/RolesSection';
import { FundamentalsSection } from './components/FundamentalsSection';
import { AboutSection } from './components/AboutSection';
import { PricingSection } from './components/PricingSection';
import { ContactPage } from './components/ContactPage';
import { InfoPage, FooterDocKey } from './components/InfoPage';
import { ProductPage } from './components/ProductPage';
import { ContactFooter } from './components/ContactFooter';
import { DemoModal } from './components/DemoModal';
import { AuthPage, AuthMode, SignedInUser } from './components/AuthPage';
import { DashboardTabId } from './data/elymentoData';
import { ProductPageId } from './data/productPagesData';

export default function App() {
  const [activePage, setActivePage] = useState<PageView>('home');
  const [activeInfoDoc, setActiveInfoDoc] = useState<FooterDocKey>('About Us');
  const [activeProductId, setActiveProductId] =
    useState<ProductPageId>('insights');
  const [activeDashboardTab, setActiveDashboardTab] =
    useState<DashboardTabId>('overview');
  const [activeHomeSection, setActiveHomeSection] = useState<
    'about' | 'pricing' | null
  >(null);
  const [pendingSection, setPendingSection] = useState<
    'about' | 'pricing' | null
  >(null);
  const [authMode, setAuthMode] = useState<AuthMode>('signup');
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [signedInUser, setSignedInUser] = useState<SignedInUser | null>(null);
  const [justSignedOut, setJustSignedOut] = useState(false);
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [preselectedProduct, setPreselectedProduct] = useState<
    string | undefined
  >(undefined);

  const handleOpenDemo = (product?: string) => {
    setPreselectedProduct(product);
    setDemoModalOpen(true);
  };

  const handleOpenInfoDoc = (doc: FooterDocKey) => {
    setActiveHomeSection(null);
    setActiveInfoDoc(doc);
    setActivePage('info');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenProductPage = (productId: ProductPageId) => {
    setActiveHomeSection(null);
    setActiveProductId(productId);
    setActivePage('product');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (activePage !== 'home' || !pendingSection) return;
    let attempts = 0;
    let cancelled = false;
    let settleTimer: number | undefined;

    const scrollToExactSection = (behavior: ScrollBehavior) => {
      const el = document.getElementById(pendingSection);
      if (!el) return false;
      const headerHeight =
        document.querySelector('header')?.getBoundingClientRect().height ?? 76;
      const targetTop = Math.max(
        0,
        Math.round(el.getBoundingClientRect().top + window.scrollY - headerHeight)
      );
      window.scrollTo({ top: targetTop, behavior });
      return true;
    };

    const tryScroll = () => {
      if (cancelled) return;
      if (scrollToExactSection('smooth')) {
        // Re-align precisely once smooth scroll & layout transitions settle
        settleTimer = window.setTimeout(() => {
          if (cancelled) return;
          const el = document.getElementById(pendingSection);
          if (el) {
            const headerHeight =
              document.querySelector('header')?.getBoundingClientRect().height ?? 76;
            const delta = el.getBoundingClientRect().top - headerHeight;
            if (Math.abs(delta) > 2) {
              window.scrollBy({ top: delta, behavior: 'auto' });
            }
          }
          setPendingSection(null);
        }, 1100);
      } else if (attempts < 25) {
        attempts += 1;
        window.setTimeout(tryScroll, 45);
      }
    };

    const timer = window.setTimeout(tryScroll, 40);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (settleTimer) window.clearTimeout(settleTimer);
    };
  }, [activePage, pendingSection]);

  const handleNavigateSection = (sectionId: 'about' | 'pricing') => {
    setActiveHomeSection(sectionId);
    setActivePage('home');
    setPendingSection(sectionId);
  };

  const handleOpenSignUp = () => {
    setActiveHomeSection(null);
    setJustSignedOut(false);
    setAuthMode('signup');
    setActivePage('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAccount = () => {
    setActiveHomeSection(null);
    setJustSignedOut(false);
    setActivePage('auth');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAuthSuccess = (user: SignedInUser, token: string) => {
    setAuthToken(token);
    setSignedInUser(user);
    setJustSignedOut(false);
  };

  const handleSignOut = () => {
    const tokenToRevoke = authToken;
    setAuthToken(null);
    setSignedInUser(null);
    setJustSignedOut(true);
    setAuthMode('signin');
    setActiveHomeSection(null);
    setActivePage('auth');
    if (tokenToRevoke) {
      fetch('/api/auth/signout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenToRevoke}` },
      }).catch(() => {
        // ignore network errors during sign out
      });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (activePage === 'auth') {
    return (
      <MotionConfig reducedMotion="user">
        <AuthPage
          mode={authMode}
          signedInUser={signedInUser}
          justSignedOut={justSignedOut}
          onChangeMode={(m) => {
            setJustSignedOut(false);
            setAuthMode(m);
          }}
          onAuthSuccess={handleAuthSuccess}
          onSignOut={handleSignOut}
          onBackHome={() => {
            setActiveHomeSection(null);
            setJustSignedOut(false);
            setActivePage('home');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onGoContact={() => {
            setActiveHomeSection(null);
            setJustSignedOut(false);
            setActivePage('contact');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-white text-[#091B46]">
        <Header
          activePage={activePage}
          activeProductId={activeProductId}
          activeHomeSection={activeHomeSection}
          signedInUser={signedInUser}
          onNavigate={(page) => {
            setActiveHomeSection(null);
            setActivePage(page);
          }}
          onNavigateSection={handleNavigateSection}
          onOpenDemo={handleOpenDemo}
          onSelectProductPage={handleOpenProductPage}
          onOpenSignUp={handleOpenSignUp}
          onOpenAccount={handleOpenAccount}
          onSignOut={handleSignOut}
        />

        <main className="flex-1">
          <AnimatePresence mode="wait">
            {activePage === 'home' && (
              <motion.div
                key="home-view"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
              >
                <HeroSection
                  activeTab={activeDashboardTab}
                  onChangeTab={setActiveDashboardTab}
                  onOpenDemo={handleOpenDemo}
                  isSignedIn={Boolean(signedInUser)}
                />
                <ClientStrip />
                <EcosystemSection onOpenProductPage={handleOpenProductPage} />
                <RolesSection
                  onSelectRoleDashboard={setActiveDashboardTab}
                  onOpenDemo={handleOpenDemo}
                />
                <FundamentalsSection />
                <AboutSection
                  onOpenDemo={handleOpenDemo}
                  onScrollToPricing={() => handleNavigateSection('pricing')}
                />
                <PricingSection onOpenDemo={handleOpenDemo} />
              </motion.div>
            )}

            {activePage === 'product' && (
              <motion.div
                key={`product-view-${activeProductId}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <ProductPage
                  productId={activeProductId}
                  onOpenDemo={handleOpenDemo}
                  isSignedIn={Boolean(signedInUser)}
                />
              </motion.div>
            )}

            {activePage === 'contact' && (
              <motion.div
                key="contact-view"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <ContactPage />
              </motion.div>
            )}

            {activePage === 'info' && (
              <motion.div
                key="info-view"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <InfoPage
                  activeDoc={activeInfoDoc}
                  onGoContact={() => {
                    setActiveHomeSection(null);
                    setActivePage('contact');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <ContactFooter
          onNavigate={(page) => {
            setActiveHomeSection(null);
            setActivePage(page);
          }}
          onOpenInfoDoc={handleOpenInfoDoc}
        />

        <DemoModal
          isOpen={demoModalOpen}
          initialFocus={preselectedProduct}
          onClose={() => setDemoModalOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
