import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';

describe('dedicated About, Pricing, and Contact landing pages', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ ok: true, referenceId: 'CNT-12345678' }), { status: 200 }))
    );
  });

  it('navigates from Header to dedicated About, Pricing, and Contact landing pages cleanly', async () => {
    const user = userEvent.setup();
    render(<App />);

    const header = screen.getByRole('banner');
    const desktopNavLabels = within(within(header).getByRole('navigation'))
      .getAllByRole('button')
      .map((btn) => btn.textContent?.trim());
    expect(desktopNavLabels).toEqual(['Home', 'Products', 'Pricing', 'About', 'Contact']);

    // 1. Dedicated About Landing Page
    await user.click(within(header).getByRole('button', { name: /^About$/i }));
    expect(
      await screen.findByRole('heading', {
        name: /Built to Turn Raw ERP Ledgers Into Daily Control/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/Practical Software Designed Around Real Teams/i)).toBeInTheDocument();

    // Verify About Hero doesn't keep Home Hero or Pricing sections mounted
    expect(screen.queryByRole('heading', { name: /Compare Plans at a Glance/i })).not.toBeInTheDocument();

    // 2. Dedicated Pricing Landing Page (via About's "View Pricing Plans" or Header)
    await user.click(within(header).getByRole('button', { name: /^Pricing$/i }));
    expect(
      await screen.findByRole('heading', {
        name: /Start With Daily Sync or Scale to Real-Time Intelligence/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Compare Plans at a Glance/i })).toBeInTheDocument();

    // Interactive Pricing FAQ toggle
    const faqBtn = screen.getByRole('button', {
      name: /Is pricing charged per user or per accounting company\?/i,
    });
    expect(faqBtn).toHaveAttribute('aria-expanded', 'false');
    await user.click(faqBtn);
    expect(faqBtn).toHaveAttribute('aria-expanded', 'true');
    expect(
      screen.getByText(/priced transparently per accounting company per month/i)
    ).toBeInTheDocument();

    // 3. Dedicated Contact Landing Page (via Pricing CTA)
    await user.click(
      screen.getByRole('button', { name: /Need custom multi-entity pricing\? Contact Us/i })
    );
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: /Let's Connect!/i })).toBeInTheDocument();
    });
  });
});
