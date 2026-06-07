import { useEffect, useState } from 'react';
import { api, formatCurrency } from '../services/api';
import Modal from '../components/Modal';
import CategoryCombobox from '../components/CategoryCombobox';
import { findCategoryByInput } from '../utils/categorySearch';

const PAYMENT_METHODS = ['cash', 'card', 'upi', 'bank_transfer', 'other'];

export default function Expenses() {
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [filters, setFilters] = useState({
    startDate: '',
    endDate: '',
    categorySearch: '',
    keyword: '',
  });
  const [form, setForm] = useState({
    categorySearch: '',
    category_id: '',
    amount: '',
    description: '',
    payment_method: 'upi',
    expense_date: new Date().toISOString().split('T')[0],
  });

  const loadCategories = async () => {
    const catRes = await api.categories.list('expense');
    setCategories(catRes.data);
    return catRes.data;
  };

  const load = async () => {
    setLoading(true);
    try {
      const cats = categories.length ? categories : await loadCategories();

      const params = {};
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      if (filters.keyword) params.keyword = filters.keyword;

      if (filters.categorySearch?.trim()) {
        const matched = findCategoryByInput(cats, filters.categorySearch);
        if (matched) {
          params.categoryId = matched.id;
        }
      }

      const expRes = await api.expenses.list(params);
      let data = expRes.data;

      if (filters.categorySearch?.trim() && !params.categoryId) {
        const key = filters.categorySearch.toLowerCase().replace(/\s+/g, '');
        data = data.filter((e) =>
          (e.category_name || '').toLowerCase().replace(/\s+/g, '').includes(key)
        );
      }

      setExpenses(data);
      if (!categories.length) setCategories(cats);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
    load();
  }, []);

  const resolveCategoryId = async (categorySearch, currentCategories) => {
    const trimmed = categorySearch?.trim();
    if (!trimmed) {
      throw new Error('Please enter a category');
    }

    let match = findCategoryByInput(currentCategories, trimmed);
    if (match) return match.id;

    const created = await api.categories.create({ name: trimmed, type: 'expense' });
    const updated = [...currentCategories, created.data];
    setCategories(updated);
    return created.data.id;
  };

  const openModal = (expense = null) => {
    if (expense) {
      setEditing(expense);
      setForm({
        categorySearch: expense.category_name || '',
        category_id: expense.category_id,
        amount: expense.amount,
        description: expense.description || '',
        payment_method: expense.payment_method,
        expense_date: expense.expense_date?.split('T')[0] || expense.expense_date,
      });
    } else {
      setEditing(null);
      setForm({
        categorySearch: '',
        category_id: '',
        amount: '',
        description: '',
        payment_method: 'upi',
        expense_date: new Date().toISOString().split('T')[0],
      });
    }
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const category_id = await resolveCategoryId(form.categorySearch, categories);
      const body = {
        category_id,
        amount: parseFloat(form.amount),
        description: form.description,
        payment_method: form.payment_method,
        expense_date: form.expense_date,
      };

      if (editing) {
        await api.expenses.update(editing.id, body);
      } else {
        await api.expenses.create(body);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this expense?')) return;
    await api.expenses.delete(id);
    load();
  };

  return (
    <>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <h2>Expenses</h2>
          <p>Track and manage your spending</p>
        </div>
        <button className="btn btn-primary" onClick={() => openModal()}>
          + Add Expense
        </button>
      </div>

      <div className="filters-bar card" style={{ padding: 16 }}>
        <div className="form-group">
          <label>From</label>
          <input
            type="date"
            className="form-control"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
          />
        </div>
        <div className="form-group">
          <label>To</label>
          <input
            type="date"
            className="form-control"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
          />
        </div>
        <div className="form-group" style={{ minWidth: 200 }}>
          <label>Category</label>
          <CategoryCombobox
            categories={categories}
            value={filters.categorySearch}
            onChange={(text) => setFilters({ ...filters, categorySearch: text })}
            placeholder="Type category (e.g. food, transport)..."
            allowEmpty
            emptyLabel="All categories"
          />
        </div>
        <div className="form-group">
          <label>Search</label>
          <input
            type="text"
            className="form-control"
            placeholder="Keyword..."
            value={filters.keyword}
            onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
          />
        </div>
        <button className="btn btn-secondary" onClick={load}>
          Apply Filters
        </button>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading">Loading...</div>
        ) : expenses.length === 0 ? (
          <div className="empty-state">No expenses found</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Description</th>
                <th>Category</th>
                <th>Payment</th>
                <th>Amount</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id}>
                  <td>{new Date(e.expense_date).toLocaleDateString()}</td>
                  <td>{e.description || '—'}</td>
                  <td>
                    <span style={{ color: e.category_color }}>{e.category_name}</span>
                  </td>
                  <td>{e.payment_method}</td>
                  <td style={{ fontWeight: 600, color: '#ef4444' }}>{formatCurrency(e.amount)}</td>
                  <td>
                    <button
                      className="btn btn-secondary btn-sm"
                      onClick={() => openModal(e)}
                      style={{ marginRight: 8 }}
                    >
                      Edit
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(e.id)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Edit Expense' : 'Add Expense'}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Category</label>
            <CategoryCombobox
              categories={categories}
              value={form.categorySearch}
              onChange={(text) => setForm({ ...form, categorySearch: text, category_id: '' })}
              onSelectCategory={(cat) => {
                if (cat) {
                  setForm((prev) => ({
                    ...prev,
                    categorySearch: cat.name,
                    category_id: cat.id,
                  }));
                }
              }}
              placeholder="Type category name..."
            />
            <p style={{ fontSize: 12, color: '#64748b', marginTop: 6 }}>
              Search is not case or space sensitive. Type a new name to create a custom category.
            </p>
          </div>
          <div className="form-row">
            <div className="form-group">
              <label>Amount</label>
              <input
                type="number"
                step="0.01"
                className="form-control"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                required
              />
            </div>
            <div className="form-group">
              <label>Date</label>
              <input
                type="date"
                className="form-control"
                value={form.expense_date}
                onChange={(e) => setForm({ ...form, expense_date: e.target.value })}
                required
              />
            </div>
          </div>
          <div className="form-group">
            <label>Payment Method</label>
            <select
              className="form-control"
              value={form.payment_method}
              onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Description</label>
            <input
              type="text"
              className="form-control"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>
          <button type="submit" className="btn btn-primary">
            {editing ? 'Update' : 'Add'} Expense
          </button>
        </form>
      </Modal>
    </>
  );
}
