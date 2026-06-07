import { useEffect, useState } from 'react';
import { api, formatCurrency } from '../services/api';
import Modal from '../components/Modal';

export default function Income() {
  const [incomes, setIncomes] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    category_id: '',
    amount: '',
    description: '',
    income_date: new Date().toISOString().split('T')[0],
  });

  const load = async () => {
    setLoading(true);
    try {
      const [incRes, catRes] = await Promise.all([api.income.list({}), api.categories.list('income')]);
      setIncomes(incRes.data);
      setCategories(catRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const openModal = (income = null) => {
    if (income) {
      setEditing(income);
      setForm({
        category_id: income.category_id,
        amount: income.amount,
        description: income.description || '',
        income_date: income.income_date?.split('T')[0] || income.income_date,
      });
    } else {
      setEditing(null);
      setForm({
        category_id: categories[0]?.id || '',
        amount: '',
        description: '',
        income_date: new Date().toISOString().split('T')[0],
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const body = { ...form, category_id: parseInt(form.category_id, 10), amount: parseFloat(form.amount) };
    try {
      if (editing) await api.income.update(editing.id, body);
      else await api.income.create(body);
      setModalOpen(false);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this income record?')) return;
    await api.income.delete(id);
    load();
  };

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>Income</h2>
          <p>Track your earnings and income sources</p>
        </div>
        <button className="btn btn-primary" onClick={() => openModal()}>+ Add Income</button>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : incomes.length === 0 ? (
          <div className="empty-state">No income records yet</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {incomes.map((i) => (
                <tr key={i.id}>
                  <td>{new Date(i.income_date).toLocaleDateString()}</td>
                  <td>{i.description || '—'}</td>
                  <td><span style={{ color: i.category_color }}>{i.category_name}</span></td>
                  <td style={{ fontWeight: 600, color: '#22c55e' }}>{formatCurrency(i.amount)}</td>
                  <td>
                    <button className="btn btn-secondary btn-sm" onClick={() => openModal(i)} style={{ marginRight: 8 }}>Edit</button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(i.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Income' : 'Add Income'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Category</label>
            <select className="form-control" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })} required>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Amount</label>
              <input type="number" step="0.01" className="form-control" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
            </div>
            <div className="form-group">
              <label>Date</label>
              <input type="date" className="form-control" value={form.income_date} onChange={(e) => setForm({ ...form, income_date: e.target.value })} required />
            </div>
          </div>
          <div className="form-group">
            <label>Description</label>
            <input type="text" className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">{editing ? 'Update' : 'Add'} Income</button>
        </form>
      </Modal>
    </>
  );
}
