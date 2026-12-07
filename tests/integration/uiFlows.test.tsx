import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../../src/App';

function setupApiFetchMock(fixedOtp = '739104') {
  const users = new Map<string, { fullName: string; companyName: string; email: string }>();
  const challenges = new Map<
    string,
    { otp: string; mode: 'signin' | 'signup'; fullName: string; companyName: string }
  >();
  const sessions = new Map<
    string,
    { fullName: string; companyName: string; email: string; signedInAt: string }
  >();
  const demos: Array<{
    id: string;
    company: string;
    erp: string;
    teamSize: string;
    focus?: string;
    status: string;
    createdAt: string;
    email: string;
  }> = [];

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input.toString();
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, string>) : {};
    const headers = new Headers(init?.headers);
    const authHeader = headers.get('Authorization') || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

    if (url.endsWith('/api/auth/send-otp')) {
      const email = (body.email || '').trim().toLowerCase();
      const mode = body.mode === 'signup' ? 'signup' : 'signin';
      const existing = users.get(email);
      if (mode === 'signin' && !existing) {
        return new Response(
          JSON.stringify({ error: 'No account found for this email. Please sign up first to create your account.' }),
          { status: 404 }
        );
      }
      if (mode === 'signup' && existing) {
        return new Response(
          JSON.stringify({ error: 'An account with this email already exists. Please sign in instead.' }),
          { status: 409 }
        );
      }
      challenges.set(email, {
        otp: fixedOtp,
        mode,
        fullName: mode === 'signup' ? body.fullName : existing!.fullName,
        companyName: mode === 'signup' ? body.companyName : existing!.companyName,
      });
      return new Response(
        JSON.stringify({
          ok: true,
          delivery: 'test-inbox',
          previewUrl: 'https://ethereal.email/message/mock-otp-preview',
          expiresInSeconds: 300,
          cooldownSeconds: 30,
        }),
        { status: 200 }
      );
    }

    if (url.endsWith('/api/auth/verify-otp')) {
      const email = (body.email || '').trim().toLowerCase();
      const ch = challenges.get(email);
      if (!ch || ch.otp !== body.otp) {
        return new Response(JSON.stringify({ error: 'Incorrect verification code.' }), { status: 401 });
      }
      challenges.delete(email);
      const userProfile = {
        fullName: ch.fullName,
        companyName: ch.companyName,
        email,
      };
      users.set(email, userProfile);
      const sessionToken = `mock-session-${email}`;
      const signedUser = { ...userProfile, signedInAt: '7 Dec 2026' };
      sessions.set(sessionToken, signedUser);
      return new Response(JSON.stringify({ ok: true, token: sessionToken, user: signedUser }), {
        status: 200,
      });
    }

    if (url.endsWith('/api/auth/me')) {
      const sessionUser = sessions.get(token);
      if (!sessionUser) {
        return new Response(JSON.stringify({ error: 'Unauthorized session.' }), { status: 401 });
      }
      return new Response(JSON.stringify({ ok: true, user: sessionUser }), { status: 200 });
    }

    if (url.endsWith('/api/auth/signout')) {
      sessions.delete(token);
      return new Response(JSON.stringify({ ok: true }), { status: 200 });
    }

    if (url.endsWith('/api/contact')) {
      return new Response(
        JSON.stringify({
          ok: true,
          referenceId: 'CNT-10293847',
          receivedAt: new Date().toISOString(),
        }),
        { status: 200 }
      );
    }

    if (url.endsWith('/api/demo')) {
      if ((init?.method || 'GET').toUpperCase() === 'GET') {
        const sessionUser = sessions.get(token);
        if (!sessionUser) {
          return new Response(JSON.stringify({ error: 'Unauthorized session.' }), { status: 401 });
        }
        return new Response(
          JSON.stringify({
            ok: true,
            demoRequests: demos.filter((d) => d.email === sessionUser.email),
          }),
          { status: 200 }
        );
      }
      const createdAt = new Date().toISOString();
      const id = `DEM-${String(demos.length + 1).padStart(8, '0')}`;
      const demoRequest = {
        id,
        company: body.company,
        erp: body.erp || 'Tally',
        teamSize: body.teamSize || '15–50 Distributors',
        focus: body.focus,
        status: 'confirmed',
        createdAt,
        email: (body.email || '').toLowerCase(),
      };
      demos.unshift(demoRequest);
      return new Response(
        JSON.stringify({
          ok: true,
          referenceId: id,
          receivedAt: createdAt,
          demoRequest,
        }),
        { status: 200 }
      );
    }

    return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
  });

  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('full-site user flow integration tests', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    setupApiFetchMock();
  });

  it('walks through Hero console tabs, filters, India map, Ecosystem, Roles, Fundamentals, About & Pricing', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Logged out state displays Book a Demo CTAs in Header and Hero
    expect(screen.getAllByRole('button', { name: /Book a Demo/i }).length).toBeGreaterThanOrEqual(2);

    // BrandLogo shows wordmark without the rounded-square mark, BUSINESS CONTROL kicker is gone,
    // and Hero displays only a concise one-liner subtitle
    const headerBanner = screen.getByRole('banner');
    expect(within(headerBanner).getByLabelText('Elymento Insights').querySelectorAll('svg')).toHaveLength(1);
    expect(screen.queryByText(/BUSINESS CONTROL/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/ELYMENTO ECOSYSTEM/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/PARTNER STORIES/i)).not.toBeInTheDocument();
    expect(
      screen.getByText(/Turn scattered ERP and field data into clear priorities and execution\./i)
    ).toBeInTheDocument();

    // 1. Hero stat detail toggles
    await user.click(screen.getByRole('button', { name: /25\+ Industries/i }));
    expect(screen.getByText(/Pre-built templates for FMCG/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /21\+ ERPs/i }));
    expect(screen.getByText(/Native connectors for Tally Prime/i)).toBeInTheDocument();

    // 2. Timeframe & ERP filter updates
    await user.click(screen.getByRole('button', { name: /^qtd$/i }));
    expect(screen.getByText('₹6.8 Cr.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^SAP B1$/i }));
    expect(screen.getByText(/Filtered: \(SAP B1\)/i)).toBeInTheDocument();

    // 3. India Map zone selection & reset
    const mapSvg = screen.getByRole('img', { name: /Regional dealer growth map of India/i });
    const zoneTitles = within(mapSvg).getAllByText(/inactive\)/i);
    expect(zoneTitles).toHaveLength(5);
    const firstPath = mapSvg.querySelector('path')!;
    await user.click(firstPath);
    expect(screen.getByRole('button', { name: /All India/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /All India/i }));
    expect(screen.queryByRole('button', { name: /All India/i })).not.toBeInTheDocument();

    // 4. Switch through all Hero console tabs & interact inside each
    const heroSection = document.getElementById('home')!;
    await user.click(within(heroSection).getByRole('tab', { name: /^Insights$/i }));
    const queueButtons = await screen.findAllByRole('button', { name: /\+ Task/i });
    await user.click(queueButtons[0]);
    expect(screen.getByRole('button', { name: /Queued ✓/i })).toBeInTheDocument();

    await user.click(within(heroSection).getByRole('tab', { name: /^OnField$/i }));
    expect(await screen.findByText(/Live Field Activity Stream/i)).toBeInTheDocument();

    await user.click(within(heroSection).getByRole('tab', { name: /^Workflow$/i }));
    const approveButtons = await screen.findAllByRole('button', { name: /^Approve$/i });
    await user.click(approveButtons[0]);
    expect(screen.getByRole('button', { name: /Approved ✓/i })).toBeInTheDocument();

    await user.click(within(heroSection).getByRole('tab', { name: /^Automation$/i }));
    const switches = await screen.findAllByRole('switch');
    expect(switches[0]).toHaveAttribute('aria-checked', 'true');
    await user.click(switches[0]);
    expect(switches[0]).toHaveAttribute('aria-checked', 'false');

    await user.click(within(heroSection).getByRole('tab', { name: /^Task$/i }));
    await user.type(
      await screen.findByPlaceholderText(/Assign a new dealer follow-up/i),
      'Call Pune Depot'
    );
    await user.click(screen.getByRole('button', { name: /^Add$/i }));
    expect(screen.getByText('Call Pune Depot')).toBeInTheDocument();

    // 5. Roles workflow expansion
    await user.click(screen.getAllByRole('button', { name: /See How Elymento Works/i })[0]);
    expect(await screen.findByText(/Daily Workflow · Business Leaders/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Hide Workflow/i }));

    // 6. Fundamentals pillar switching
    await user.click(screen.getByRole('button', { name: /^Working Capital$/i }));
    expect(await screen.findByText('Working Capital Health')).toBeInTheDocument();

    // 7. Confirm About & Pricing are separated from Home, then navigate via Header to test them
    expect(screen.queryByRole('button', { name: /Choose Enterprise/i })).not.toBeInTheDocument();

    const header = screen.getByRole('banner');
    await user.click(within(header).getByRole('button', { name: /^About$/i }));
    await user.click(await screen.findByRole('button', { name: /Zero-Spreadsheet Discipline/i }));

    await user.click(within(header).getByRole('button', { name: /^Pricing$/i }));
    await user.click(await screen.findByRole('button', { name: /Choose Enterprise/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText(/Enterprise Plan \(₹1,999 \/ month\)/i)).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: /Confirm Demo Request/i }));
    expect(within(dialog).getByText(/Please enter your name and company name/i)).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/Full Name/i), 'Aarav Mehta');
    await user.type(within(dialog).getByLabelText(/Company Name/i), 'Apex Distributors');
    await user.type(within(dialog).getByLabelText(/Work Email/i), 'aarav@apex.in');
    await user.type(within(dialog).getByLabelText(/Phone Number/i), '+91 98200 11223');
    await user.click(within(dialog).getByRole('button', { name: /Confirm Demo Request/i }));

    expect(await within(dialog).findByText(/Demo Request Confirmed/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/Reference: DEM-/i)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: /Back to Elymento Insights/i }));
  });

  it('navigates ContactPage and all Footer InfoPage documents interactively', async () => {
    const user = userEvent.setup();
    render(<App />);

    // Open Contact page from header
    await user.click(within(screen.getByRole('banner')).getByRole('button', { name: /^Contact$/i }));
    expect(await screen.findByText(/Let's Connect!/i)).toBeInTheDocument();

    // Validation & backend submit
    await user.click(screen.getByRole('button', { name: /Submit now/i }));
    expect(screen.getByText(/Please enter your full name/i)).toBeInTheDocument();
    await user.type(screen.getByPlaceholderText('Full name*'), 'Riya Verma');
    await user.type(screen.getByPlaceholderText('Email address*'), 'riya@company.in');
    await user.type(screen.getByPlaceholderText('Phone number*'), '+91 9876543210');
    await user.click(screen.getByRole('button', { name: /Submit now/i }));

    expect(await screen.findByText(/Message Received/i)).toBeInTheDocument();
    expect(screen.getByText(/Reference: CNT-/i)).toBeInTheDocument();

    // Switch detail card to Phone number
    await user.click(screen.getByRole('heading', { name: /Phone number/i }));
    expect(await screen.findByText(/Direct Line:/i)).toBeInTheDocument();

    // Footer InfoPage navigation (We're Hiring & Blogs & Newsletter)
    const footer = screen.getByRole('contentinfo');
    await user.click(within(footer).getByRole('button', { name: "We're Hiring" }));
    expect(await screen.findByText(/Join the Team Engineering Distribution Clarity/i)).toBeInTheDocument();
    await user.click(screen.getAllByRole('button', { name: /Apply Now/i })[0]);
    expect(screen.getByRole('button', { name: /Interest Noted/i })).toBeInTheDocument();

    await user.click(within(footer).getByRole('button', { name: 'Blogs' }));
    expect(await screen.findByText(/Insights & Field Notes/i)).toBeInTheDocument();

    await user.click(within(footer).getByRole('button', { name: 'Newsletter' }));
    await user.click(await screen.findByText(/Issue #13/i));
    expect(await screen.findByText(/clear 92% of repeat distributor orders/i)).toBeInTheDocument();
  });

  it('completes real Email OTP sign-in, hides every Book a Demo CTA while logged in, and resets state on sign-out', async () => {
    const fetchMock = setupApiFetchMock('739104');
    const user = userEvent.setup();
    render(<App />);

    // Open mobile menu while logged out -> confirms Book a Demo is shown in header, mobile menu, and hero
    await user.click(screen.getByRole('button', { name: /Toggle navigation menu/i }));
    expect(screen.getAllByRole('button', { name: /Book a Demo/i }).length).toBeGreaterThanOrEqual(3);

    // Navigate to AuthPage via Sign up
    const header = screen.getByRole('banner');
    await user.click(within(header).getAllByRole('button', { name: /^Sign up$/i })[0]);

    // Unregistered user trying Sign in is blocked and offered quick switch to Sign up
    await user.click(screen.getAllByRole('button', { name: /^Sign in$/i })[0]);
    await user.type(screen.getByLabelText(/^Email$/i), 'mukul@elymento.ai');
    await user.click(screen.getByRole('button', { name: /Send code/i }));
    expect(await screen.findByText(/No account found for this email/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Create an account with this email/i }));

    // Validation check on empty Sign up submission (email stays prefilled, full name required)
    await user.click(screen.getByRole('button', { name: /Create account/i }));
    expect(screen.getByText(/Please enter your full name/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Full name/i), 'Mukul Gurjar');
    await user.type(screen.getByLabelText(/Company name/i), 'Elymento Corp');
    await user.click(screen.getByRole('button', { name: /Create account/i }));

    // OTP step rendered after POST /api/auth/send-otp
    await waitFor(() => {
      expect(screen.getByText(/Check your email/i)).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: /Open sent email to read OTP/i })).toHaveAttribute(
      'href',
      'https://ethereal.email/message/mock-otp-preview'
    );

    await user.type(screen.getByLabelText(/Verification code/i), '739104');
    await user.click(screen.getByRole('button', { name: /Verify & Create account/i }));

    // Signed-in confirmation screen
    await waitFor(() => {
      expect(screen.getByText(/Signed In Successfully/i)).toBeInTheDocument();
    });
    expect(screen.getAllByText('Mukul Gurjar').length).toBeGreaterThanOrEqual(1);

    // Navigate to Home while logged in -> zero Book a Demo buttons anywhere (header, mobile menu, hero)
    await user.click(screen.getByRole('button', { name: /Go to Home/i }));
    await waitFor(() => {
      expect(document.getElementById('home')).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Toggle navigation menu/i }));
    expect(screen.queryAllByRole('button', { name: /Book a Demo/i })).toHaveLength(0);
    expect(within(screen.getByRole('banner')).getAllByText('Mukul Gurjar').length).toBeGreaterThanOrEqual(1);

    // Navigate to a Product page while logged in -> still zero Book a Demo buttons
    await user.click(within(screen.getByRole('banner')).getByRole('button', { name: /^Products$/i }));
    await user.click(within(screen.getByRole('banner')).getByRole('menuitem', { name: /Elymento OnField/i }));
    await waitFor(() => {
      expect(screen.getByText(/Complete visibility and control over every field sales activity/i)).toBeInTheDocument();
    });
    expect(screen.queryAllByRole('button', { name: /Book a Demo/i })).toHaveLength(0);

    // Sign out -> revokes token via /api/auth/signout, clears AuthPage fields, and restores Book a Demo
    await user.click(within(screen.getByRole('banner')).getAllByRole('button', { name: /Sign out/i })[0]);
    await waitFor(() => {
      expect(screen.getByText(/You have signed out safely/i)).toBeInTheDocument();
    });
    expect((screen.getByLabelText(/^Email$/i) as HTMLInputElement).value).toBe('');

    await user.click(screen.getByRole('button', { name: /Back to Home/i }));
    await waitFor(() => {
      expect(document.getElementById('home')).toBeInTheDocument();
    });
    expect(screen.getAllByRole('button', { name: /Book a Demo/i }).length).toBeGreaterThanOrEqual(2);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/signout',
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('opens the full 21-ERP directory modal from "& 15 more", supports filtering/search, and dismisses cleanly', async () => {
    const user = userEvent.setup();
    render(<App />);

    const moreButton = screen.getByRole('button', { name: /& 15 more/i });
    expect(moreButton).toHaveAttribute('aria-expanded', 'false');
    await user.click(moreButton);

    const erpDialog = await screen.findByRole('dialog', {
      name: /All Supported ERPs & Accounting Systems/i,
    });
    expect(within(erpDialog).getByText(/Showing 21 of 21 ERPs/i)).toBeInTheDocument();
    expect(within(erpDialog).getByText('Marg ERP 9+')).toBeInTheDocument();
    expect(within(erpDialog).getByText('Oracle NetSuite')).toBeInTheDocument();

    // Category filter
    await user.click(within(erpDialog).getByRole('button', { name: /^Enterprise ERP$/i }));
    expect(within(erpDialog).getByText(/Showing 7 of 21 ERPs/i)).toBeInTheDocument();
    expect(within(erpDialog).queryByText('Marg ERP 9+')).not.toBeInTheDocument();

    // Search filter across all categories
    await user.click(within(erpDialog).getByRole('button', { name: /^All$/i }));
    await user.type(within(erpDialog).getByLabelText(/Search supported ERPs/i), 'Odoo');
    expect(within(erpDialog).getByText(/Showing 1 of 21 ERPs/i)).toBeInTheDocument();
    expect(within(erpDialog).getByText('Odoo ERP')).toBeInTheDocument();

    // Escape closes modal
    await user.keyboard('{Escape}');
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /All Supported ERPs & Accounting Systems/i })
      ).not.toBeInTheDocument();
    });

    // Reopen and use "Preview in console" on Tally Prime
    await user.click(moreButton);
    const reopenedDialog = await screen.findByRole('dialog', {
      name: /All Supported ERPs & Accounting Systems/i,
    });
    const previewButtons = within(reopenedDialog).getAllByRole('button', {
      name: /Preview in console/i,
    });
    await user.click(previewButtons[0]);
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /All Supported ERPs & Accounting Systems/i })
      ).not.toBeInTheDocument();
    });
    expect(screen.getByText(/Filtered: \(Tally\)/i)).toBeInTheDocument();
  });

  it('handles non-JSON 404 API responses cleanly on DemoModal and AuthPage Sign up without misleading suggestions', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('<html>404 Not Found</html>', { status: 404, headers: { 'Content-Type': 'text/html' } }))
    );

    const user = userEvent.setup();
    render(<App />);

    // DemoModal non-JSON 404
    await user.click(within(screen.getByRole('banner')).getAllByRole('button', { name: /Book a Demo/i })[0]);
    const dialog = await screen.findByRole('dialog');
    await user.type(within(dialog).getByLabelText(/Full Name/i), 'Mukul Sankhere');
    await user.type(within(dialog).getByLabelText(/Company Name/i), 'Meridian Distributors');
    await user.type(within(dialog).getByLabelText(/Work Email/i), 'mukul@meridian.in');
    await user.type(within(dialog).getByLabelText(/Phone Number/i), '8574574734');
    await user.click(within(dialog).getByRole('button', { name: /Confirm Demo Request/i }));
    expect(
      await within(dialog).findByText(/Demo booking service is temporarily unavailable/i)
    ).toBeInTheDocument();
    await user.keyboard('{Escape}');

    // AuthPage Sign up non-JSON 404 must not show "Create an account with this email"
    await user.click(within(screen.getByRole('banner')).getAllByRole('button', { name: /Sign up/i })[0]);
    await user.type(await screen.findByLabelText(/Full name/i), 'Mukul Sankhere');
    await user.type(screen.getByLabelText(/Company name/i), 'Meridian Distributors');
    await user.type(screen.getByLabelText(/^Email$/i), 'mukul@meridian.in');
    await user.click(screen.getByRole('button', { name: /Create account/i }));

    expect(
      await screen.findByText(/Verification service is temporarily unavailable/i)
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Create an account with this email/i })).not.toBeInTheDocument();
  });
});
