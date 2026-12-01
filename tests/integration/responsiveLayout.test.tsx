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
  });
});
