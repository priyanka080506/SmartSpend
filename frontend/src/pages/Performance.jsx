import { useEffect, useState } from 'react';
import { api } from '../services/api';

export default function Performance() {
  const [metrics, setMetrics] = useState(null);
  const [performance, setPerformance] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [metricsRes, perfRes] = await Promise.all([api.cache.metrics(), api.cache.performance()]);
      setMetrics(metricsRes.data);
      setPerformance(perfRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleInvalidate = async () => {
    await api.cache.invalidate();
    load();
  };

  if (loading) return <div className="loading">Loading cache metrics...</div>;

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>Cache Performance</h2>
          <p>LRU Cache statistics — HashMap + Doubly Linked List (O(1) operations)</p>
        </div>
        <button className="btn btn-secondary" onClick={handleInvalidate}>
          Invalidate My Cache
        </button>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-card-label">Cache Hits</div>
          <div className="stat-card-value" style={{ color: '#22c55e' }}>{metrics?.hits ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Cache Misses</div>
          <div className="stat-card-value" style={{ color: '#ef4444' }}>{metrics?.misses ?? 0}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Hit Rate</div>
          <div className="stat-card-value balance">{metrics?.hitRate ?? '0%'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-label">Cache Size</div>
          <div className="stat-card-value">
            {metrics?.size ?? 0} / {metrics?.capacity ?? 100}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <h3 className="card-title">Performance Comparison</h3>
          <div className="cache-metric">
            <span>Avg Cache Response</span>
            <strong>{metrics?.avgCacheResponseMs ?? 0} ms</strong>
          </div>
          <div className="cache-metric">
            <span>Avg Database Response</span>
            <strong>{metrics?.avgDatabaseResponseMs ?? 0} ms</strong>
          </div>
          <div className="cache-metric">
            <span>Performance Improvement</span>
            <strong style={{ color: '#22c55e' }}>{metrics?.performanceImprovement ?? 0}%</strong>
          </div>
          <div className="cache-metric">
            <span>Evictions</span>
            <strong>{metrics?.evictions ?? 0}</strong>
          </div>
          <div className="cache-metric">
            <span>Cache Sets</span>
            <strong>{metrics?.sets ?? 0}</strong>
          </div>
        </div>

        <div className="card">
          <h3 className="card-title">How LRU Cache Works</h3>
          <p style={{ fontSize: 14, color: '#64748b', lineHeight: 1.7 }}>
            SmartSpend uses a custom LRU (Least Recently Used) cache built from scratch using a{' '}
            <strong>HashMap</strong> for O(1) key lookups and a <strong>Doubly Linked List</strong> for O(1)
            insertion, deletion, and access. Frequently accessed data — dashboard summaries, monthly analytics,
            user profiles, and recent transactions — is served from memory instead of hitting MySQL on every
            request.
          </p>
          <ul style={{ fontSize: 14, color: '#64748b', marginTop: 16, paddingLeft: 20 }}>
            <li>Dashboard data cached per user/month</li>
            <li>Analytics queries cached with TTL</li>
            <li>Auto-invalidation on expense/income changes</li>
            <li>Cache hit/miss tracking for monitoring</li>
          </ul>
        </div>
      </div>

      <div className="card">
        <h3 className="card-title">Recent Request Log</h3>
        {performance.length === 0 ? (
          <div className="empty-state">No performance data yet. Navigate the app to generate cache activity.</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Cache Key</th>
                <th>Source</th>
                <th>Response Time</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {performance.map((p, i) => (
                <tr key={i}>
                  <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{p.key}</td>
                  <td>
                    <span className={`badge ${p.source === 'cache' ? 'badge-cache' : 'badge-db'}`}>{p.source}</span>
                  </td>
                  <td>{p.responseTimeMs} ms</td>
                  <td>{new Date(p.timestamp).toLocaleTimeString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
