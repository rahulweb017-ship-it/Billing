import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { FormEvent, ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, supabaseConfigured } from './lib/supabase';

type OverviewRow = {
  installs_total: number;
  active_users_7d: number;
  invoices_total: number;
  invoice_value_total: string | number;
  pro_upgrades_total: number;
};

type DailyInvoiceRow = {
  day: string;
  invoice_count: number;
  total_value: string | number;
};

type DailyActiveUsersRow = {
  day: string;
  active_users: number;
};

type VersionRow = {
  app_version: string;
  install_count: number;
};

type DashboardData = {
  overview: OverviewRow | null;
  invoiceDaily: DailyInvoiceRow[];
  activeUsersDaily: DailyActiveUsersRow[];
  versions: VersionRow[];
};

const emptyDashboard: DashboardData = {
  overview: null,
  invoiceDaily: [],
  activeUsersDaily: [],
  versions: [],
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });

const formatTooltipLabel = (label: ReactNode) => {
  if (typeof label === 'string') return formatDate(label);
  return label;
};

function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);
  const [loadingDashboard, setLoadingDashboard] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [data, setData] = useState<DashboardData>(emptyDashboard);

  useEffect(() => {
    if (!supabaseConfigured) return;
    supabase.auth
      .getSession()
      .then(({ data: { session: currentSession } }) => setSession(currentSession))
      .finally(() => setCheckingSession(false));

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, currentSession) => {
      setSession(currentSession);
    });
    return () => {
      subscription.subscription.unsubscribe();
    };
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!session) return;
    setLoadingDashboard(true);
    setError(null);

    const [overviewResult, invoiceResult, activeResult, versionsResult] = await Promise.all([
      supabase.from('dashboard_overview').select('*').single<OverviewRow>(),
      supabase.from('daily_invoice_stats').select('*').order('day', { ascending: true }).limit(30),
      supabase.from('daily_active_users').select('*').order('day', { ascending: true }).limit(30),
      supabase.from('version_distribution').select('*').limit(10),
    ]);

    const failed = [overviewResult, invoiceResult, activeResult, versionsResult].find((r) => r.error);
    if (failed?.error) {
      setError(failed.error.message);
      setLoadingDashboard(false);
      return;
    }

    setData({
      overview: overviewResult.data,
      invoiceDaily: (invoiceResult.data ?? []) as DailyInvoiceRow[],
      activeUsersDaily: (activeResult.data ?? []) as DailyActiveUsersRow[],
      versions: (versionsResult.data ?? []) as VersionRow[],
    });
    setLoadingDashboard(false);
  }, [session]);

  useEffect(() => {
    if (!session) return;
    void loadDashboard();
  }, [session, loadDashboard]);

  const onLogin = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const { error: loginError } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (loginError) setError(loginError.message);
  };

  const totalRevenue = useMemo(() => {
    const value = data.overview?.invoice_value_total ?? 0;
    return Number(value) || 0;
  }, [data.overview]);

  if (!supabaseConfigured) {
    return (
      <main className="screen center-card">
        <div className="card">
          <h1>Instant Bill Admin</h1>
          <p>Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in admin/.env.local and restart the app.</p>
        </div>
      </main>
    );
  }

  if (checkingSession) {
    return (
      <main className="screen center-card">
        <div className="card">Checking session...</div>
      </main>
    );
  }

  if (!session) {
    return (
      <main className="screen center-card">
        <form className="card form" onSubmit={onLogin}>
          <h1>Instant Bill Admin</h1>
          <p>Sign in with your Supabase admin user.</p>
          <label>
            Email
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            Password
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </label>
          {error ? <p className="error">{error}</p> : null}
          <button type="submit">Sign in</button>
        </form>
      </main>
    );
  }

  return (
    <main className="screen">
      <header className="topbar">
        <h1>Instant Bill Admin</h1>
        <div className="topbar-actions">
          <button type="button" onClick={() => void loadDashboard()} disabled={loadingDashboard}>
            {loadingDashboard ? 'Refreshing...' : 'Refresh'}
          </button>
          <button type="button" onClick={() => void supabase.auth.signOut()}>
            Sign out
          </button>
        </div>
      </header>

      {error ? <p className="error">{error}</p> : null}

      <section className="metrics-grid">
        <article className="card metric">
          <h2>App users</h2>
          <p>{data.overview?.installs_total ?? 0}</p>
        </article>
        <article className="card metric">
          <h2>Active users (7d)</h2>
          <p>{data.overview?.active_users_7d ?? 0}</p>
        </article>
        <article className="card metric">
          <h2>Invoices created</h2>
          <p>{data.overview?.invoices_total ?? 0}</p>
        </article>
        <article className="card metric">
          <h2>Invoice value</h2>
          <p>₹{totalRevenue.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</p>
        </article>
        <article className="card metric">
          <h2>Pro upgrades</h2>
          <p>{data.overview?.pro_upgrades_total ?? 0}</p>
        </article>
      </section>

      <section className="charts-grid">
        <article className="card chart-card">
          <h2>Invoices (last 30 days)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data.invoiceDaily}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" tickFormatter={formatDate} />
              <YAxis />
              <Tooltip labelFormatter={formatTooltipLabel} />
              <Line type="monotone" dataKey="invoice_count" stroke="#0ea5a4" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </article>

        <article className="card chart-card">
          <h2>Daily active users (last 30 days)</h2>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={data.activeUsersDaily}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" tickFormatter={formatDate} />
              <YAxis />
              <Tooltip labelFormatter={formatTooltipLabel} />
              <Bar dataKey="active_users" fill="#0f766e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </article>
      </section>

      <section className="card">
        <h2>App versions</h2>
        <table>
          <thead>
            <tr>
              <th>Version</th>
              <th>Installs</th>
            </tr>
          </thead>
          <tbody>
            {data.versions.map((row) => (
              <tr key={row.app_version}>
                <td>{row.app_version}</td>
                <td>{row.install_count}</td>
              </tr>
            ))}
            {data.versions.length === 0 ? (
              <tr>
                <td colSpan={2}>No data yet</td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </section>
    </main>
  );
}

export default App;
