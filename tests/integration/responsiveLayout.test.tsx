import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';

describe('cross-device viewport fitting & responsive container guards', () => {
  it('enforces horizontal overflow clipping, dynamic modal viewport heights, and scrollable mobile navigation', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    // Root shell prevents horizontal overflow while maintaining 100dvh fit
    const rootShell = container.firstElementChild as HTMLElement;
    expect(rootShell.className).toContain('overflow-x-clip');
    expect(rootShell.className).toContain('min-h-dvh');
    expect(screen.getByRole('main').className).toContain('min-w-0');

    // Mobile drawer stays scrollable within short/landscape viewports
    await user.click(screen.getByRole('button', { name: /Toggle navigation menu/i }));
    const header = screen.getByRole('banner');
    const drawer = header.querySelector('.overscroll-contain');
    expect(drawer).not.toBeNull();
    expect(drawer!.className).toContain('max-h-[calc(100dvh-68px)]');
    expect(drawer!.className).toContain('overflow-y-auto');

    // DemoModal fits inside short/mobile viewports with internal vertical scroll
    await user.click(within(header).getAllByRole('button', { name: /Book a Demo/i })[0]);
    const demoDialog = await screen.findByRole('dialog');
    const modalPanel = demoDialog.querySelector('.overscroll-contain');
    expect(modalPanel).not.toBeNull();
    expect(modalPanel!.className).toContain('max-h-[calc(100dvh-2rem)]');
    expect(modalPanel!.className).toContain('overflow-y-auto');

    await user.keyboard('{Escape}');

    // ERP directory modal stays bounded within dynamic viewport height
    await user.click(screen.getByRole('button', { name: /& 15 more/i }));
    const erpDialog = await screen.findByRole('dialog', {
      name: /All Supported ERPs & Accounting Systems/i,
    });
    const erpPanel = erpDialog.querySelector('.max-h-\\[calc\\(100dvh-2rem\\)\\]');
    expect(erpPanel).not.toBeNull();
    await user.keyboard('{Escape}');

    // BrandLogo uses responsive sizing so 320px headers fit cleanly without clipping
    const brandWordmark = within(header).getByText('ELYM').parentElement as HTMLElement;
    expect(brandWordmark.className).toContain('text-[15.5px]');
    expect(brandWordmark.className).toContain('sm:text-[19px]');

    // Role card titles wrap cleanly instead of truncating on narrow screens
    const firstRoleTitle = screen.getByRole('heading', { name: 'Business Leaders' });
    expect(firstRoleTitle.className).not.toContain('truncate');

    // Pricing tiers keep extra vertical clearance on stacked mobile cards before desktop grid
    await user.click(within(header).getAllByRole('button', { name: 'Pricing' })[0]);
    const starterHeading = await screen.findByRole('heading', { name: 'Starter' });
    const pricingTierGrid = starterHeading.closest('.grid');
    expect(pricingTierGrid).not.toBeNull();
    expect(pricingTierGrid!.className).toContain('gap-6');
    expect(pricingTierGrid!.className).toContain('lg:gap-5');

    // Pricing comparison matrix wrapper is keyboard-focusable and bounded horizontally
    const comparisonWrapper = screen.getByLabelText(/Compare plans at a glance table/i);
    expect(comparisonWrapper).toHaveAttribute('tabindex', '0');
    expect(comparisonWrapper.className).toContain('overflow-x-auto');
    expect(comparisonWrapper.className).toContain('overscroll-x-contain');

    // Product 5-card winning grid spans the 5th card across 2 tablet columns to avoid an orphan slot
    await user.click(within(header).getByRole('button', { name: /Products/i }));
    await user.click(within(header).getByRole('menuitem', { name: /Elymento Insights/i }));
    const fifthWinningHeading = await screen.findByRole('heading', { name: /Stronger Accountability/i });
    const fifthWinningCard = fifthWinningHeading.closest('.last\\:sm\\:col-span-2');
    expect(fifthWinningCard).not.toBeNull();

    // Non-Insights product dashboard tab pills meet >=44px tap-target height
    await user.click(within(header).getByRole('button', { name: /Products/i }));
    await user.click(within(header).getByRole('menuitem', { name: /Elymento OnField/i }));
    const onFieldTabBtn = await screen.findByRole('button', { name: /^OnField$/i });
    expect(onFieldTabBtn.className).toContain('min-h-[44px]');
  });

  it('enforces WebView vh->dvh fallbacks, >=44px nav/footer/role/auth touch targets, and zoom-safe inputs without 100vw overhang', async () => {
    const user = userEvent.setup();
    const { container } = render(<App />);

    // 1. Root shell and Hero carry layered vh->dvh fallback helper classes
    const rootShell = container.firstElementChild as HTMLElement;
    expect(rootShell.className).toContain('dvh-screen');
    const heroSection = container.querySelector('#home') as HTMLElement;
    expect(heroSection.className).toContain('dvh-hero-section');

    // 2. Desktop nav links and footer doc links enforce >=44px touch targets (Android Desktop Mode safe)
    const header = screen.getByRole('banner');
    for (const label of ['Home', 'Products', 'Pricing', 'About', 'Contact']) {
      const btn = within(header).getByRole('button', { name: new RegExp(`^${label}$`, 'i') });
      expect(btn.className).toContain('min-h-[44px]');
    }

    const footer = screen.getByRole('contentinfo');
    for (const docLabel of ['About Us', 'ToS', 'Privacy Policy', 'Newsletter']) {
      const docBtn = within(footer).getByRole('button', { name: docLabel });
      expect(docBtn.className).toContain('min-h-[44px]');
    }

    // 3. Role action CTAs meet >=44px touch target
    const seeHowBtns = screen.getAllByRole('button', { name: /See How Elymento Works/i });
    expect(seeHowBtns.length).toBeGreaterThan(0);
    for (const btn of seeHowBtns) {
      expect(btn.className).toContain('min-h-[44px]');
    }

    // 4. Hero Task tab supports responsive add & toggle with zoom-safe input
    const taskTab = screen.getByRole('tab', { name: /^Task$/i });
    await user.click(taskTab);
    const taskInput = await screen.findByPlaceholderText(/Assign a new dealer follow-up/i);
    expect(taskInput.className).toContain('text-base');
    await user.type(taskInput, 'Audit mobile WebView layout');
    await user.click(screen.getByRole('button', { name: /^Add$/i }));
    expect(screen.getByText('Audit mobile WebView layout')).toBeInTheDocument();

    // 5. DemoModal inputs prevent mobile zoom-on-focus (16px text-base on mobile) and enforce >=44px height
    await user.click(within(header).getAllByRole('button', { name: /Book a Demo/i })[0]);
    const demoDialog = await screen.findByRole('dialog');
    const demoPanel = demoDialog.querySelector('.dvh-modal-panel');
    expect(demoPanel).not.toBeNull();
    expect(within(demoDialog).getByLabelText(/Full Name/i).className).toContain('text-base');
    expect(within(demoDialog).getByLabelText(/Work Email/i).className).toContain('min-h-[44px]');
    await user.keyboard('{Escape}');

    // 6. ContactPage uses max-w-full instead of max-w-[100vw] blur overhang and zoom-safe fields
    await user.click(within(header).getByRole('button', { name: 'Contact' }));
    const contactName = await screen.findByLabelText(/Full name/i);
    expect(contactName.className).toContain('text-base');
    expect(contactName.className).toContain('min-h-[44px]');
    expect(container.innerHTML).not.toContain('max-w-[100vw]');

    // 7. AuthPage renders split dvh-screen, zoom-safe inputs, and >=44px controls cleanly across mode switches
    await user.click(within(header).getAllByRole('button', { name: /Sign up/i })[0]);
    const authRoot = container.firstElementChild as HTMLElement;
    expect(authRoot.className).toContain('dvh-screen');

    const fullNameInput = await screen.findByLabelText(/Full name/i);
    const emailInput = screen.getByLabelText(/^Email$/i);
    expect(fullNameInput.className).toContain('text-base');
    expect(fullNameInput.className).toContain('min-h-[44px]');
    expect(emailInput.className).toContain('text-base');

    // Validate client-side form error wrapping and mode switch
    await user.click(screen.getByRole('button', { name: /Create account/i }));
    expect(screen.getByRole('alert')).toHaveTextContent(/Please enter your full name/i);

    await user.click(screen.getAllByRole('button', { name: /^Sign in$/i })[0]);
    expect(screen.getByRole('heading', { name: /^Sign in$/i })).toBeInTheDocument();
  });

  it('supports Linux, macOS, and Windows scaling, scroll-lock, focus restoration, and light native controls', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const css = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
    const html = fs.readFileSync(path.resolve(process.cwd(), 'index.html'), 'utf8');

    // 1. HTML & CSS declare light color-scheme, stable scrollbar gutter, cross-OS fonts, and Windows High Contrast rules
    expect(html).toContain('<meta name="color-scheme" content="light" />');
    expect(css).toContain('color-scheme: light;');
    expect(css).toContain('scrollbar-gutter: stable;');
    expect(css).toContain('"Segoe UI"');
    expect(css).toContain('"Noto Sans"');
    expect(css).toContain('"Ubuntu"');
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toContain('@media (min-width: 1024px) and (max-height: 760px)');
    expect(css).toContain('min-height: clamp(480px, calc(100dvh - 96px), 660px);');

    const user = userEvent.setup();
    const { container } = render(<App />);

    // 2. Hero console uses compact flexible min-height for 100% front-page fit without overlapping ERP connector lines
    const heroSection = container.querySelector('#home') as HTMLElement;
    const heroConsole = heroSection.querySelector('.dvh-hero-console') as HTMLElement;
    expect(heroConsole.className).toContain('lg:min-h-[clamp(480px,calc(100dvh-96px),660px)]');
    expect(heroConsole.className).not.toContain('lg:h-[clamp(560px');

    const erpTreeSvg = heroConsole.querySelector('svg[viewBox="0 0 540 32"]') as SVGSVGElement;
    expect(erpTreeSvg).not.toBeNull();
    expect(erpTreeSvg.getAttribute('class')).toContain('overflow-hidden');
    expect(erpTreeSvg.getAttribute('class')).not.toContain('overflow-visible');
    expect(erpTreeSvg.querySelector('circle[cx="270"][cy="6"]')).not.toBeNull();

    // 3. DemoModal locks root scroll while open, restores scroll + focus on Escape, and forces light select contrast
    const header = screen.getByRole('banner');
    const bookDemoTrigger = within(header).getAllByRole('button', { name: /Book a Demo/i })[0];
    bookDemoTrigger.focus();
    await user.click(bookDemoTrigger);
    const demoDialog = await screen.findByRole('dialog');
    expect(document.documentElement.style.overflow).toBe('hidden');
    const erpSelect = within(demoDialog).getByLabelText(/Primary ERP \/ Accounting/i);
    expect(erpSelect.className).toContain('bg-white');
    expect(erpSelect.className).toContain('text-[#091B46]');

    await user.keyboard('{Escape}');
    expect(document.documentElement.style.overflow).toBe('');
    expect(document.activeElement).toBe(bookDemoTrigger);

    // 4. ErpDirectoryModal also locks root scroll cleanly and restores it on close
    const moreErpBtn = screen.getByRole('button', { name: /& 15 more/i });
    await user.click(moreErpBtn);
    await screen.findByRole('dialog', { name: /All Supported ERPs & Accounting Systems/i });
    expect(document.documentElement.style.overflow).toBe('hidden');
    await user.keyboard('{Escape}');
    expect(document.documentElement.style.overflow).toBe('');

    // 5. Product 5-column cards break long titles cleanly at 1024px desktop width & Bento uses non-overlapping flex header
    await user.click(within(header).getByRole('button', { name: /Products/i }));
    await user.click(within(header).getByRole('menuitem', { name: /Elymento Insights/i }));
    const fifthWinningHeading = await screen.findByRole('heading', { name: /Stronger Accountability/i });
    expect(fifthWinningHeading.className).toContain('break-words');
    expect(container.innerHTML).not.toContain('absolute right-7 top-8');

    // 6. AuthPage places form pane first on mobile/tablet while keeping desktop 2-column layout
    await user.click(within(header).getAllByRole('button', { name: /Sign up/i })[0]);
    const authGrid = container.firstElementChild as HTMLElement;
    const leftPane = authGrid.children[0] as HTMLElement;
    const rightPane = authGrid.children[1] as HTMLElement;
    expect(leftPane.className).toContain('order-2');
    expect(leftPane.className).toContain('lg:order-1');
    expect(rightPane.className).toContain('order-1');
    expect(rightPane.className).toContain('lg:order-2');

    // 7. Cross-OS fallback typography metrics, base line-height, and bounded bar track guards
    expect(css).toContain('font-family: "Plus Jakarta Fallback";');
    expect(css).toContain('font-family: "Bricolage Fallback";');
    expect(css).toContain('line-height: 1.5;');
    expect(css).toContain('font-synthesis: style;');
    expect(heroConsole.querySelector('.aspect-\\[252\\/276\\]')).not.toBeNull();
    const cyLabel = within(heroConsole).getByText('CY');
    expect(cyLabel.parentElement?.querySelector('.flex-1.min-h-0')).not.toBeNull();
  });
});

