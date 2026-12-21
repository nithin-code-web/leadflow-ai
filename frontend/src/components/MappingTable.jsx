const STATUS_STYLES = {
  matched: {
    label: "Matched",
    bg: "rgba(0,229,160,0.12)",
    border: "rgba(0,229,160,0.3)",
    color: "var(--accent-green)",
  },
  needs_review: {
    label: "Needs Review",
    bg: "rgba(255,181,71,0.12)",
    border: "rgba(255,181,71,0.3)",
    color: "var(--accent-amber)",
  },
  unmapped: {
    label: "Unmapped",
    bg: "rgba(255,255,255,0.06)",
    border: "var(--border-subtle)",
    color: "var(--text-muted)",
  },
};

function MappingTable({ mapping }) {
  const details =
    mapping?.details && mapping.details.length > 0
      ? mapping.details
      : Object.entries(mapping?.fieldMapping ?? {}).map(([sourceHeader, targetField]) => ({
          sourceHeader,
          targetField,
          status: targetField === "unknown" ? "unmapped" : "matched",
        }));

  const matchedCount = details.filter((d) => d.status === "matched").length;
  const reviewCount = details.filter((d) => d.status === "needs_review").length;

  return (
    <div className="section-card">
      <div className="section-header">
        <div className="section-icon" style={{ background: "linear-gradient(135deg, #a259ff 0%, #4f8ef7 100%)" }}>
          🧠
        </div>
        <div style={{ flex: 1 }}>
          <div className="section-title">AI Header Mapping</div>
          <div className="section-subtitle">
            {details.length} column{details.length !== 1 ? "s" : ""} analyzed against CRM schema
          </div>
        </div>
        <div className="ai-badge">
          <span className="ai-badge-dot" />
          Gemini AI
        </div>
      </div>

      {/* Summary chips */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginBottom: "20px" }}>
        <span style={{
          display: "inline-flex", alignItems: "center", gap: "6px",
          fontSize: "0.75rem", fontWeight: 600,
          background: "rgba(0,229,160,0.1)", border: "1px solid rgba(0,229,160,0.3)",
          borderRadius: "999px", padding: "3px 12px", color: "var(--accent-green)"
        }}>
          ✓ {matchedCount} matched
        </span>
        {reviewCount > 0 && (
          <span style={{
            display: "inline-flex", alignItems: "center", gap: "6px",
            fontSize: "0.75rem", fontWeight: 600,
            background: "rgba(255,181,71,0.1)", border: "1px solid rgba(255,181,71,0.3)",
            borderRadius: "999px", padding: "3px 12px", color: "var(--accent-amber)"
          }}>
            ⚠ {reviewCount} merged / needs review
          </span>
        )}
      </div>

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: "40px", textAlign: "center", color: "var(--text-muted)" }}>#</th>
              <th>Your CSV Header</th>
              <th style={{ width: "60px", textAlign: "center" }}></th>
              <th>CRM Field</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {details.map((item, index) => {
              const style = STATUS_STYLES[item.status] || STATUS_STYLES.unmapped;
              return (
                <tr key={item.sourceHeader}>
                  <td style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "0.75rem", fontFamily: "var(--font-mono)" }}>
                    {index + 1}
                  </td>
                  <td className="mapping-csv-col">{item.sourceHeader}</td>
                  <td className="arrow-cell">→</td>
                  <td className="mapping-crm-col">{item.targetField}</td>
                  <td>
                    <span
                      style={{
                        display: "inline-block",
                        padding: "2px 10px",
                        borderRadius: "999px",
                        fontSize: "0.72rem",
                        fontWeight: 600,
                        background: style.bg,
                        border: `1px solid ${style.border}`,
                        color: style.color,
                      }}
                    >
                      {style.label}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default MappingTable;
