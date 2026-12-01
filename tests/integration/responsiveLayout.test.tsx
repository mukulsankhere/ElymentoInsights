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
    await user.click(within(header).getByRole('button', { name: 'Pricing' }));
    const starterHeading = await screen.findByRole('heading', { name: 'Starter' });
    const pricingTierGrid = starterHeading.closest('.grid');
    expect(pricingTierGrid).not.toBeNull();
    expect(pricingTierGrid!.className).toContain('gap-6');
    expect(pricingTierGrid!.className).toContain('lg:gap-5');

    // Product 5-card winning grid spans the 5th card across 2 tablet columns to avoid an orphan slot
    await user.click(within(header).getByRole('button', { name: /Products/i }));
    await user.click(within(header).getByRole('menuitem', { name: /Elymento Insights/i }));
    const fifthWinningHeading = await screen.findByRole('heading', { name: /Stronger Accountability/i });
    const fifthWinningCard = fifthWinningHeading.closest('.last\\:sm\\:col-span-2');
    expect(fifthWinningCard).not.toBeNull();
  });
});
