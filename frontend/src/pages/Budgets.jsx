import { useEffect, useState } from 'react';
import { api, formatCurrency } from '../services/api';
import Modal from '../components/Modal';

export default function Budgets() {
  const now = new Date();
  const [data, setData] = useState(null);
  const [meta, setMeta] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [form, setForm] = useState({ category_id: '', amount: '', month: now.getMonth() + 1, year: now.getFullYear() });

  const load = async () => {
    setLoading(true);
    try {
      const [budgetRes, catRes] = await Promise.all([
        api.budgets.list({ month, year }),
        api.categories.list('expense'),
      ]);
      setData(budgetRes.data);
      setMeta(budgetRes.meta);
      setCategories(catRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [month, year]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.budgets.create({
        ...form,
        category_id: form.category_id ? parseInt(form.category_id, 10) : null,
        amount: parseFloat(form.amount),
        month: parseInt(form.month, 10),
        year: parseInt(form.year, 10),
      });
      setModalOpen(false);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this budget?')) return;
    await api.budgets.delete(id);
    load();
  };

  const budgets = data?.budgets || [];

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>Budget Planning</h2>
          <p>
            Set and track monthly budgets
            {meta && (
              <span className={`badge ${meta.source === 'cache' ? 'badge-cache' : 'badge-db'}`} style={{ marginLeft: 8 }}>
                {meta.source}
              </span>
            )}
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setModalOpen(true)}>+ Create Budget</button>
      </div>

      <div className="filters-bar" style={{ marginBottom: 24 }}>
        <div className="form-group">
          <label>Month</label>
          <select className="form-control" value={month} onChange={(e) => setMonth(parseInt(e.target.value, 10))}>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {new Date(2000, i).toLocaleString('default', { month: 'long' })}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Year</label>
          <input type="number" className="form-control" value={year} onChange={(e) => setYear(parseInt(e.target.value, 10))} />
        </div>
      </div>

      {loading ? (
        <div className="loading">Loading...</div>
      ) : budgets.length === 0 ? (
        <div className="card empty-state">No budgets for this period. Create one to start tracking.</div>
      ) : (
        <div className="stats-grid">
          {budgets.map((b) => {
            const pct = b.utilizationPercent || 0;
            const barClass = b.overBudget ? 'danger' : pct > 80 ? 'warning' : 'safe';
            return (
              <div key={b.id} className="stat-card">
                <div className="stat-card-label">{b.category_name || 'Overall Budget'}</div>
                <div className="stat-card-value" style={{ fontSize: 22 }}>
                  {formatCurrency(b.spent)} <span style={{ fontSize: 14, color: '#64748b' }}>/ {formatCurrency(b.amount)}</span>
                </div>
                <div className="progress-bar" style={{ marginTop: 12 }}>
                  <div className={`progress-fill ${barClass}`} style={{ width: `${Math.min(pct, 100)}%` }} />
                </div>
                <p style={{ fontSize: 12, marginTop: 8, color: '#64748b' }}>
                  {pct.toFixed(1)}% used · {formatCurrency(b.remaining)} remaining
                </p>
                {b.overBudget && <span className="badge badge-danger">Over Budget</span>}
                <button className="btn btn-danger btn-sm" style={{ marginTop: 12 }} onClick={() => handleDelete(b.id)}>
                  Delete
                </button>
              </div>
            );
          })}
        </div>
      )}

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Create Budget">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Category (leave empty for overall)</label>
            <select className="form-control" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
              <option value="">Overall Budget</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Budget Amount</label>
            <input type="number" step="0.01" className="form-control" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Month</label>
              <input type="number" min="1" max="12" className="form-control" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Year</label>
              <input type="number" className="form-control" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} required />
            </div>
          </div>
          <button type="submit" className="btn btn-primary">Create Budget</button>
        </form>
      </Modal>
    </>
  );
}
