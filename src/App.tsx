/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { MotionConfig, AnimatePresence, motion } from 'motion/react';
import { Header, PageView } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ClientStrip } from './components/ClientStrip';
import { EcosystemSection } from './components/EcosystemSection';
import { RolesSection } from './components/RolesSection';
import { FundamentalsSection } from './components/FundamentalsSection';
import { TestimonialsSection } from './components/TestimonialsSection';
import { AboutPage } from './components/AboutPage';
import { PricingPage } from './components/PricingPage';
import { ContactPage } from './components/ContactPage';
import { InfoPage, FooterDocKey } from './components/InfoPage';
import { ProductPage } from './components/ProductPage';
import { ContactFooter } from './components/ContactFooter';
import { DemoModal } from './components/DemoModal';
import { AuthPage, AuthMode, SignedInUser } from './components/AuthPage';
import { DashboardTabId } from './data/elymentoData';
import { ProductPageId } from './data/productPagesData';
import { apiUrl } from './lib/api';

export default function App() {
  const [activePage, setActivePage] = useState<PageView>('home');
  const [activeInfoDoc, setActiveInfoDoc] = useState<FooterDocKey>('About Us');
  const [activeProductId, setActiveProductId] = useState<ProductPageId>('insights');
  const [activeDashboardTab, setActiveDashboardTab] = useState<DashboardTabId>('overview');

  const [authMode, setAuthMode] = useState<AuthMode>('signup');
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [signedInUser, setSignedInUser] = useState<SignedInUser | null>(null);
  const [justSignedOut, setJustSignedOut] = useState(false);

  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [preselectedProduct, setPreselectedProduct] = useState<string | undefined>(undefined);

  const isSignedIn = Boolean(signedInUser);

  const scrollToTop = () => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
  };

  const navigateToPage = (page: PageView) => {
    setJustSignedOut(false);
    setActivePage(page);
    scrollToTop();
  };

  const handleOpenDemo = (product?: string) => {
    setPreselectedProduct(product);
    setDemoModalOpen(true);
  };

  const handleOpenInfoDoc = (doc: FooterDocKey) => {
    setActiveInfoDoc(doc);
    navigateToPage('info');
  };

  const handleOpenProductPage = (productId: ProductPageId) => {
    setActiveProductId(productId);
    navigateToPage('product');
  };

  const handleOpenSignUp = () => {
    setAuthMode('signup');
    navigateToPage('auth');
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
    setActivePage('auth');

    if (tokenToRevoke) {
      fetch(apiUrl('/api/auth/signout'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${tokenToRevoke}` },
      }).catch(() => {});
    }
    scrollToTop();
  };

  if (activePage === 'auth') {
    return (
      <MotionConfig reducedMotion="user">
        <AuthPage
          mode={authMode}
          signedInUser={signedInUser}
          authToken={authToken}
          justSignedOut={justSignedOut}
          onChangeMode={(nextMode) => {
            setJustSignedOut(false);
            setAuthMode(nextMode);
          }}
          onAuthSuccess={handleAuthSuccess}
          onSignOut={handleSignOut}
          onBackHome={() => navigateToPage('home')}
          onGoContact={() => navigateToPage('contact')}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-dvh dvh-screen flex flex-col bg-white text-[#091B46] overflow-x-clip">
        <Header
          activePage={activePage}
          activeProductId={activeProductId}
          signedInUser={signedInUser}
          onNavigate={navigateToPage}
          onOpenDemo={handleOpenDemo}
          onSelectProductPage={handleOpenProductPage}
          onOpenSignUp={handleOpenSignUp}
          onOpenAccount={() => navigateToPage('auth')}
          onSignOut={handleSignOut}
        />

        <main className="flex-1 min-w-0">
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
                  isSignedIn={isSignedIn}
                />
                <ClientStrip />
                <EcosystemSection onOpenProductPage={handleOpenProductPage} />
                <RolesSection
                  onSelectRoleDashboard={setActiveDashboardTab}
                  onOpenDemo={handleOpenDemo}
                />
                <FundamentalsSection />
                <TestimonialsSection />
              </motion.div>
            )}

            {activePage === 'about' && (
              <motion.div
                key="about-view"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <AboutPage
                  isSignedIn={isSignedIn}
                  onOpenDemo={handleOpenDemo}
                  onGoPricing={() => navigateToPage('pricing')}
                  onGoContact={() => navigateToPage('contact')}
                />
              </motion.div>
            )}

            {activePage === 'pricing' && (
              <motion.div
                key="pricing-view"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              >
                <PricingPage
                  onOpenDemo={handleOpenDemo}
                  onGoContact={() => navigateToPage('contact')}
                />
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
                  isSignedIn={isSignedIn}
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
                  onGoContact={() => navigateToPage('contact')}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        <ContactFooter
          onNavigate={navigateToPage}
          onOpenInfoDoc={handleOpenInfoDoc}
        />

        <DemoModal
          isOpen={demoModalOpen}
          initialFocus={preselectedProduct}
          authToken={authToken}
          signedInUser={signedInUser}
          onClose={() => setDemoModalOpen(false)}
        />
      </div>
    </MotionConfig>
  );
}
