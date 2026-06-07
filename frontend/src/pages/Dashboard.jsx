import { useEffect, useState } from 'react';
import { api, formatCurrency } from '../services/api';
import StatCard from '../components/StatCard';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const now = new Date();

  useEffect(() => {
    api.analytics
      .dashboard({ month: now.getMonth() + 1, year: now.getFullYear() })
      .then((res) => {
        setData(res.data);
        setMeta(res.meta);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading dashboard...</div>;
  if (!data) return <div className="empty-state">Unable to load dashboard</div>;

  return (
    <>
      <div className="page-header">
        <h2>Dashboard</h2>
        <p>
          Overview for {now.toLocaleString('default', { month: 'long', year: 'numeric' })}
          {meta && (
            <span className={`badge ${meta.source === 'cache' ? 'badge-cache' : 'badge-db'}`} style={{ marginLeft: 8 }}>
              {meta.source} · {meta.responseTimeMs?.toFixed(2)}ms
            </span>
          )}
        </p>
      </div>

      {data.overBudgetAlerts?.length > 0 && (
        <div className="alert alert-warning">
          ⚠️ {data.overBudgetAlerts.length} budget(s) exceeded this month
        </div>
      )}

      <div className="stats-grid">
        <StatCard label="Total Income" value={formatCurrency(data.totalIncome)} type="income" />
        <StatCard label="Total Expenses" value={formatCurrency(data.totalExpense)} type="expense" />
        <StatCard label="Balance" value={formatCurrency(data.balance)} type="balance" />
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Recent Transactions</h3>
          {data.recentTransactions?.length === 0 ? (
            <div className="empty-state">No transactions yet</div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {data.recentTransactions.map((t) => (
                  <tr key={`${t.type}-${t.id}`}>
                    <td>{t.description || t.category_name}</td>
                    <td>
                      <span style={{ color: t.category_color }}>{t.category_name}</span>
                    </td>
                    <td style={{ color: t.type === 'income' ? '#22c55e' : '#ef4444', fontWeight: 600 }}>
                      {t.type === 'income' ? '+' : '-'}
                      {formatCurrency(t.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card">
          <h3 className="card-title">Budget Status</h3>
          {data.budgetStatus?.length === 0 ? (
            <div className="empty-state">No budgets set for this month</div>
          ) : (
            data.budgetStatus.map((b) => {
              const pct = b.amount > 0 ? Math.min((b.spent / b.amount) * 100, 100) : 0;
              const barClass = pct > 100 ? 'danger' : pct > 80 ? 'warning' : 'safe';
              return (
                <div key={b.id} style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                    <span>{b.category_name || 'Overall Budget'}</span>
                    <span>
                      {formatCurrency(b.spent)} / {formatCurrency(b.amount)}
                    </span>
                  </div>
                  <div className="progress-bar">
                    <div className={`progress-fill ${barClass}`} style={{ width: `${pct}%` }} />
                  </div>
                  {b.overBudget && <span className="badge badge-danger" style={{ marginTop: 4 }}>Over Budget</span>}
                </div>
              );
            })
          )}
        </div>
      </div>
    </>
  );
}
