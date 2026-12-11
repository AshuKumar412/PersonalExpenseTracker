// Reusable summary metric card for the dashboard
function StatCard({ label, value, subtitle }) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>
      <strong className="stat-value">{value}</strong>
      {subtitle && <span className="stat-subtitle">{subtitle}</span>}
    </div>
  );
}

export default StatCard;
