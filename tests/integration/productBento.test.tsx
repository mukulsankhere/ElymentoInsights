import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductPage } from '../../src/components/ProductPage';

describe('product page Section 3 Bento differentiation', () => {
  it('renders four distinct Bento experiences across Insights, OnField, Workflow, and DMS', async () => {
    const user = userEvent.setup();
    const onOpenDemo = vi.fn();

    const { rerender } = render(
      <ProductPage productId="insights" onOpenDemo={onOpenDemo} />
    );

    // 1. Insights: ERP Billing chart + MTD/QTD toggle + Tilted Phone ("Good Morning!")
    expect(screen.getByText(/Replace manual spreadsheet merges with live sales, margin, and stock clarity\./i)).toBeInTheDocument();
    expect(screen.getByText(/ERP Billing vs Target \(QTD\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Good Morning!/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'MTD' }));
    expect(screen.getByText(/ERP Billing vs Target \(MTD\)/i)).toBeInTheDocument();

    // 2. OnField: Live Beat Coverage + Live Route Tracker + Field Visit Execution Log
    rerender(<ProductPage productId="onfield" onOpenDemo={onOpenDemo} />);
    expect(screen.getByText(/Plan beat routes, verify outlet check-ins, and capture field orders live\./i)).toBeInTheDocument();
    expect(screen.getByText(/Pune South Territory Beat/i)).toBeInTheDocument();
    expect(screen.getByText(/Field Visit Execution Log/i)).toBeInTheDocument();
    expect(screen.queryByText(/Good Morning!/i)).not.toBeInTheDocument();

    const onfieldCheckboxes = screen.getAllByRole('checkbox');
    expect(onfieldCheckboxes[2]).toHaveAttribute('aria-checked', 'false');
    await user.click(onfieldCheckboxes[2]);
    expect(onfieldCheckboxes[2]).toHaveAttribute('aria-checked', 'true');

    // 3. Workflow: Rule pipeline + Approval Queue + interactive Approve toggle
    rerender(<ProductPage productId="workflow" onOpenDemo={onOpenDemo} />);
    expect(screen.getByText(/Automate credit approvals, scheme overrides, and exception follow-ups effortlessly\./i)).toBeInTheDocument();
    expect(screen.getByText(/Automated Exception Sign-Offs/i)).toBeInTheDocument();
    expect(screen.getByText(/Workflow Throughput/i)).toBeInTheDocument();
    expect(screen.queryByText(/Pune South Territory Beat/i)).not.toBeInTheDocument();

    const workflowCheckboxes = screen.getAllByRole('checkbox');
    expect(workflowCheckboxes[2]).toHaveTextContent('Approve');
    await user.click(workflowCheckboxes[2]);
    expect(workflowCheckboxes[2]).toHaveTextContent('Approved ✓');

    // 4. DMS: Distributor Portal + Depot Stock Fill-Rate + Claims & Dispatch Ledger
    rerender(<ProductPage productId="dms" onOpenDemo={onOpenDemo} />);
    expect(screen.getByText(/Sync primary billing, distributor closing stock, and claim settlements in one portal\./i)).toBeInTheDocument();
    expect(screen.getByText(/Distributor Portal · Live Ledger/i)).toBeInTheDocument();
    expect(screen.getByText(/Depot Stock Fill-Rate/i)).toBeInTheDocument();
    expect(screen.queryByText(/Automated Exception Sign-Offs/i)).not.toBeInTheDocument();

    // Clicking Inspect invokes onOpenDemo with the active product name
    await user.click(screen.getByRole('button', { name: 'Inspect' }));
    expect(onOpenDemo).toHaveBeenCalledWith('Elymento DMS');
  });
});
