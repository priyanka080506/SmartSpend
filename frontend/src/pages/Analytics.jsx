import { useEffect, useState } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import { api, formatCurrency } from '../services/api';

const COLORS = ['#4F46E5', '#22C55E', '#EF4444', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#64748B'];

export default function Analytics() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth() + 1;

  const [categories, setCategories] = useState([]);
  const [trends, setTrends] = useState([]);
  const [incomeVsExpense, setIncomeVsExpense] = useState(null);
  const [insights, setInsights] = useState(null);
  const [topCategories, setTopCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.analytics.categories({ month, year }),
      api.analytics.trends({ year }),
      api.analytics.incomeVsExpense({ year }),
      api.analytics.insights(),
      api.analytics.topCategories({ limit: 5 }),
    ])
      .then(([cat, tr, ive, ins, top]) => {
        setCategories(cat.data);
        setTrends(tr.data);
        setIncomeVsExpense(ive.data);
        setInsights(ins.data);
        setTopCategories(top.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading analytics...</div>;

  const pieData = categories.map((c) => ({ name: c.name, value: c.total }));

  return (
    <>
      <div className="page-header">
        <h2>Analytics</h2>
        <p>Spending patterns, trends, and insights</p>
      </div>

      {incomeVsExpense && (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-card-label">Annual Income</div>
            <div className="stat-card-value income">{formatCurrency(incomeVsExpense.income)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">Annual Expenses</div>
            <div className="stat-card-value expense">{formatCurrency(incomeVsExpense.expense)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">Net Savings</div>
            <div className="stat-card-value balance">{formatCurrency(incomeVsExpense.netSavings)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-card-label">Savings Rate</div>
            <div className="stat-card-value">{incomeVsExpense.savingsRate}%</div>
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Monthly Trends ({year})</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="monthName" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip formatter={(v) => formatCurrency(v)} />
              <Legend />
              <Bar dataKey="income" fill="#22c55e" name="Income" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" fill="#ef4444" name="Expense" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="card-title">Category Breakdown (This Month)</h3>
          {pieData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={100} label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}>
                  {pieData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatCurrency(v)} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="empty-state">No expense data this month</div>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Savings Trend</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={trends}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="monthName" />
              <YAxis />
              <Tooltip formatter={(v) => formatCurrency(v)} />
              <Line type="monotone" dataKey="savings" stroke="#4F46E5" strokeWidth={2} dot={{ fill: '#4F46E5' }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 className="card-title">Top Spending Categories</h3>
          {topCategories.length === 0 ? (
            <div className="empty-state">No data</div>
          ) : (
            <table className="table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Transactions</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {topCategories.map((c) => (
                  <tr key={c.name}>
                    <td><span style={{ color: c.color }}>{c.name}</span></td>
                    <td>{c.transactions}</td>
                    <td style={{ fontWeight: 600 }}>{formatCurrency(c.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {insights && (
        <div className="card">
          <h3 className="card-title">Spending Insights (Last 30 Days)</h3>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-card-label">Avg Daily Spending</div>
              <div className="stat-card-value">{formatCurrency(insights.avgDailySpending)}</div>
            </div>
            {insights.highestSpendingDay && (
              <div className="stat-card">
                <div className="stat-card-label">Highest Spending Day</div>
                <div className="stat-card-value" style={{ fontSize: 18 }}>
                  {new Date(insights.highestSpendingDay.expense_date).toLocaleDateString()}
                  <br />
                  <span style={{ fontSize: 14 }}>{formatCurrency(insights.highestSpendingDay.total)}</span>
                </div>
              </div>
            )}
          </div>
          {insights.paymentMethodBreakdown?.length > 0 && (
            <table className="table" style={{ marginTop: 16 }}>
              <thead>
                <tr>
                  <th>Payment Method</th>
                  <th>Count</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {insights.paymentMethodBreakdown.map((p) => (
                  <tr key={p.payment_method}>
                    <td>{p.payment_method}</td>
                    <td>{p.count}</td>
                    <td>{formatCurrency(p.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </>
  );
}
