import { useEffect, useState } from 'react';
import { api } from '../services/api';
import StatCard from '../components/StatCard';
import { formatCurrency } from '../services/api';

export default function Admin() {
  const [userStats, setUserStats] = useState(null);
  const [systemUsage, setSystemUsage] = useState(null);
  const [cacheMetrics, setCacheMetrics] = useState(null);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.admin.userStats(),
      api.admin.systemUsage(),
      api.admin.cacheMetrics(),
      api.admin.comparePerformance(),
    ])
      .then(([users, system, cache, comp]) => {
        setUserStats(users.data);
        setSystemUsage(system.data);
        setCacheMetrics(cache.data);
        setComparison(comp.data);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading">Loading admin panel...</div>;

  return (
    <>
      <div className="page-header">
        <h2>Admin Panel</h2>
        <p>System monitoring and cache administration</p>
      </div>

      <div className="stats-grid">
        <StatCard label="Total Users" value={userStats?.totalUsers ?? 0} />
        <StatCard label="Total Expenses" value={userStats?.totalExpenses ?? 0} />
        <StatCard label="Income Records" value={userStats?.totalIncomeRecords ?? 0} />
        <StatCard
          label="Platform Volume"
          value={formatCurrency(userStats?.platformVolume?.expenses ?? 0)}
          subtitle={`Income: ${formatCurrency(userStats?.platformVolume?.income ?? 0)}`}
        />
      </div>

      {comparison && (
        <div className="card">
          <h3 className="card-title">Cache vs Database Benchmark</h3>
          <div className="stats-grid">
            <StatCard label="Database Response" value={`${comparison.databaseResponseMs} ms`} type="expense" />
            <StatCard label="Cache Response" value={`${comparison.cacheResponseMs} ms`} type="income" />
            <StatCard label="Speedup Factor" value={`${comparison.speedupFactor}x`} type="balance" />
            <StatCard label="Improvement" value={`${comparison.improvementPercent}%`} />
          </div>
        </div>
      )}

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Live Cache Metrics</h3>
          {cacheMetrics?.liveCache && (
            <>
              <div className="cache-metric">
                <span>Hit Rate</span>
                <strong>{cacheMetrics.liveCache.hitRate}</strong>
              </div>
              <div className="cache-metric">
                <span>Hits / Misses</span>
                <strong>
                  {cacheMetrics.liveCache.hits} / {cacheMetrics.liveCache.misses}
                </strong>
              </div>
              <div className="cache-metric">
                <span>Cache Size</span>
                <strong>
                  {cacheMetrics.liveCache.size} / {cacheMetrics.liveCache.capacity}
                </strong>
              </div>
              <div className="cache-metric">
                <span>Evictions</span>
                <strong>{cacheMetrics.liveCache.evictions}</strong>
              </div>
            </>
          )}
        </div>

        <div className="card">
          <h3 className="card-title">Weekly Activity</h3>
          {systemUsage?.weeklyStats && (
            <>
              <div className="cache-metric">
                <span>Expenses (7 days)</span>
                <strong>{systemUsage.weeklyStats.expenses_week}</strong>
              </div>
              <div className="cache-metric">
                <span>Income (7 days)</span>
                <strong>{systemUsage.weeklyStats.income_week}</strong>
              </div>
              <div className="cache-metric">
                <span>New Users (7 days)</span>
                <strong>{systemUsage.weeklyStats.new_users_week}</strong>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Recent Users</h3>
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {userStats?.recentUsers?.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{new Date(u.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
