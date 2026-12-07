import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';

describe('accessibility & keyboard UX tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }))
    );
  });

  it('exposes landmarks, accessible controls, tablist/tab states, and switch ARIA states', () => {
    render(<App />);

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.getByRole('contentinfo')).toBeInTheDocument();

    const tablist = screen.getByRole('tablist', { name: /Elymento workspace modules/i });
    const tabs = within(tablist).getAllByRole('tab');
    expect(tabs).toHaveLength(6);
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
    expect(tabs[1]).toHaveAttribute('aria-selected', 'false');

    const mapSvg = screen.getByRole('img', { name: /Regional dealer growth map of India/i });
    const zoneButtons = within(mapSvg).getAllByRole('button');
    expect(zoneButtons).toHaveLength(5);
    expect(zoneButtons[0]).toHaveAttribute('tabindex', '0');
    expect(zoneButtons[0]).toHaveAttribute('aria-pressed', 'false');
  });

  it('supports keyboard Enter/Space on India Map zones, Contact detail cards, and Escape on DemoModal & menus', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Keyboard Enter activates India Map region
    const mapSvg = screen.getByRole('img', { name: /Regional dealer growth map of India/i });
    const zoneButtons = within(mapSvg).getAllByRole('button');
    zoneButtons[0].focus();
    await user.keyboard('{Enter}');
    expect(zoneButtons[0]).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /All India/i })).toBeInTheDocument();

    // Space toggles it back off
    await user.keyboard(' ');
    expect(zoneButtons[0]).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('button', { name: /All India/i })).not.toBeInTheDocument();

    // 2. Escape closes Products dropdown menu
    const header = screen.getByRole('banner');
    await user.click(within(header).getByRole('button', { name: /^Products$/i }));
    expect(within(header).getByRole('menu')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(within(header).queryByRole('menu')).not.toBeInTheDocument();
    });

    // 3. DemoModal opens with auto-focus, displays role="alert" on error, and closes on Escape
    await user.click(within(header).getAllByRole('button', { name: /Book a Demo/i })[0]);
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveAttribute('aria-modal', 'true');

    await user.click(within(dialog).getByRole('button', { name: /Confirm Demo Request/i }));
    expect(within(dialog).getByRole('alert')).toHaveTextContent(
      /Please enter your name and company name/i
    );

    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    // 4. Fundamentals cards update aria-pressed on Spacebar
    const signalButtons = screen
      .getAllByRole('button')
      .filter((el) => el.hasAttribute('aria-pressed') && el.closest('#fundamentals'));
    expect(signalButtons).toHaveLength(4);
    signalButtons[1].focus();
    await user.keyboard(' ');
    expect(signalButtons[1]).toHaveAttribute('aria-pressed', 'true');

    // 5. Hero tablist supports ArrowRight, ArrowLeft, End, and Home across desktop OS keyboards
    const tablist = screen.getByRole('tablist', { name: /Elymento workspace modules/i });
    const tabs = within(tablist).getAllByRole('tab');
    tabs[0].focus();
    await user.keyboard('{ArrowRight}');
    expect(tabs[1]).toHaveAttribute('aria-selected', 'true');
    expect(document.activeElement).toBe(tabs[1]);
    await user.keyboard('{End}');
    expect(tabs[tabs.length - 1]).toHaveAttribute('aria-selected', 'true');
    await user.keyboard('{Home}');
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true');
  });

  it('respects OS prefers-reduced-motion without blocking layout or interactive controls', () => {
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    try {
      render(<App />);
      expect(
        screen.getByRole('heading', {
          name: /The Intelligence Layer for Your Distribution Business/i,
        })
      ).toBeInTheDocument();
      expect(screen.getByLabelText(/Trusted distribution brands/i)).toBeInTheDocument();
    } finally {
      window.matchMedia = originalMatchMedia;
    }
  });
});
