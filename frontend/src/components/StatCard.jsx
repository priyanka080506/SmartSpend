export default function StatCard({ label, value, type, subtitle }) {
  return (
    <div className="stat-card">
      <div className="stat-card-label">{label}</div>
      <div className={`stat-card-value ${type || ''}`}>{value}</div>
      {subtitle && <p style={{ fontSize: 12, color: '#64748b', marginTop: 4 }}>{subtitle}</p>}
    </div>
  );
}
