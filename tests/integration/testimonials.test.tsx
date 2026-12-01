import { describe, expect, it } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TestimonialsSection } from '../../src/components/TestimonialsSection';

describe('TestimonialsSection', () => {
  it('renders all four partner quotes and filters them interactively by product', async () => {
    const user = userEvent.setup();
    render(<TestimonialsSection />);

    expect(
      screen.getByRole('heading', { name: /Trusted by Distribution Leaders Across India/i })
    ).toBeInTheDocument();
    expect(screen.getByText(/Rajeshwari Kulkarni/i)).toBeInTheDocument();
    expect(screen.getByText(/Siddharth Bansal/i)).toBeInTheDocument();
    expect(screen.getByText(/Meenakshi Iyer/i)).toBeInTheDocument();
    expect(screen.getByText(/Harshvardhan Joshi/i)).toBeInTheDocument();

    const filterList = screen.getByRole('tablist', {
      name: /Filter partner testimonials by product/i,
    });
    const onFieldTab = within(filterList).getByRole('tab', { name: 'OnField' });
    await user.click(onFieldTab);

    expect(onFieldTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByText(/Siddharth Bansal/i)).toBeInTheDocument();
    expect(screen.queryByText(/Rajeshwari Kulkarni/i)).not.toBeInTheDocument();

    await user.click(within(filterList).getByRole('tab', { name: 'All Partners' }));
    expect(screen.getByText(/Rajeshwari Kulkarni/i)).toBeInTheDocument();
    expect(screen.getByText(/Branch margin leaks and overdue dealers surface at 8 AM automatically\./i)).toBeInTheDocument();
    expect(screen.getByText(/Harshvardhan Joshi/i)).toBeInTheDocument();
  });
});
