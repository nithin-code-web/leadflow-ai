import { useState } from "react";
import api, { getApiErrorMessage } from "../api/api";

const CRM_FIELD_OPTIONS = [
  "fullName",
  "email",
  "phone",
  "company",
  "city",
  "state",
  "country",
  "leadStatus",
  "source",
  "notes",
  "unknown",
];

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

function MappingTable({ importId, mapping, onMappingUpdated }) {
  const details =
    mapping?.details && mapping.details.length > 0
      ? mapping.details
      : Object.entries(mapping?.fieldMapping ?? {}).map(([sourceHeader, targetField]) => ({
          sourceHeader,
          targetField,
          status: targetField === "unknown" ? "unmapped" : "matched",
          isUserEdited: false,
        }));

  const [draftMapping, setDraftMapping] = useState(() => {
    const initial = {};
    for (const d of details) {
      initial[d.sourceHeader] = d.targetField;
    }
    return initial;
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const hasChanges = details.some((d) => draftMapping[d.sourceHeader] !== d.targetField);
  const matchedCount = details.filter((d) => d.status === "matched").length;
  const reviewCount = details.filter((d) => d.status === "needs_review").length;

  const handleFieldChange = (sourceHeader, newTarget) => {
    setDraftMapping((prev) => ({
      ...prev,
      [sourceHeader]: newTarget,
    }));
  };

  const handleSaveMapping = async () => {
    if (!importId) return;
    setSaving(true);
    setError(null);
    try {
      const res = await api.patch(`/imports/${importId}/mapping`, {
        fieldMapping: draftMapping,
      });
      onMappingUpdated?.(res.data);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to update mapping."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="section-card">
      <div className="section-header" style={{ flexWrap: "wrap" }}>
        <div className="section-icon" style={{ background: "linear-gradient(135deg, #a259ff 0%, #4f8ef7 100%)" }}>
          🧠
        </div>
        <div style={{ flex: 1 }}>
          <div className="section-title">AI Header Mapping</div>
          <div className="section-subtitle">
            {details.length} column{details.length !== 1 ? "s" : ""} analyzed — edit any dropdown and re-transform
          </div>
        </div>
        <div className="ai-badge">
          <span className="ai-badge-dot" />
          Gemini AI
        </div>
      </div>

      {error && (
        <div className="error-banner">
          <span className="error-icon">⚠️</span>
          <span>{error}</span>
          <button className="error-close" type="button" onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* Summary chips */}
      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center", marginBottom: "20px" }}>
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
        {importId && hasChanges && (
          <button
            type="button"
            className="btn btn-primary"
            style={{ marginLeft: "auto", padding: "6px 14px", fontSize: "0.8rem" }}
            disabled={saving}
            onClick={handleSaveMapping}
          >
            {saving ? "Re-transforming…" : "💾 Save Mapping & Re-Transform"}
          </button>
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
              const currentValue = draftMapping[item.sourceHeader] ?? item.targetField;
              const isModified = currentValue !== item.targetField;

              return (
                <tr key={item.sourceHeader}>
                  <td style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "0.75rem", fontFamily: "var(--font-mono)" }}>
                    {index + 1}
                  </td>
                  <td className="mapping-csv-col">{item.sourceHeader}</td>
                  <td className="arrow-cell">→</td>
                  <td>
                    {importId ? (
                      <select
                        value={currentValue}
                        onChange={(e) => handleFieldChange(item.sourceHeader, e.target.value)}
                        aria-label={`CRM field for ${item.sourceHeader}`}
                        style={{
                          padding: "4px 10px",
                          borderRadius: "var(--radius-sm)",
                          background: "var(--bg-elevated)",
                          color: currentValue === "unknown" ? "var(--text-muted)" : "var(--accent-green)",
                          border: `1px solid ${isModified ? "var(--accent-blue)" : "var(--border-subtle)"}`,
                          fontFamily: "var(--font-mono)",
                          fontSize: "0.8rem",
                          outline: "none",
                          cursor: "pointer",
                        }}
                      >
                        {CRM_FIELD_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="mapping-crm-col">{item.targetField}</span>
                    )}
                  </td>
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
                    {(item.isUserEdited || isModified) && (
                      <span
                        style={{
                          display: "inline-block",
                          marginLeft: "6px",
                          padding: "2px 8px",
                          borderRadius: "999px",
                          fontSize: "0.68rem",
                          fontWeight: 600,
                          background: "rgba(79,142,247,0.12)",
                          border: "1px solid rgba(79,142,247,0.3)",
                          color: "var(--accent-blue)",
                        }}
                      >
                        {isModified ? "Unsaved" : "Edited"}
                      </span>
                    )}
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
