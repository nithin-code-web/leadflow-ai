import { useState } from "react";
import api, { getApiErrorMessage } from "../api/api";

function ErrorReportTable({ importId, errors = [], stats }) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState(null);

  const handleDownloadErrors = async () => {
    if (!importId) return;
    setDownloading(true);
    setDownloadError(null);
    try {
      const res = await api.get(`/imports/${importId}/errors/export`, {
        responseType: "blob",
      });
      const blob = new Blob([res.data], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "leadflow-errors.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(getApiErrorMessage(err, "Failed to download error report."));
    } finally {
      setDownloading(false);
    }
  };

  if (!errors || errors.length === 0) {
    return (
      <div className="section-card" style={{ padding: "var(--space-5) var(--space-8)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
          <span style={{ fontSize: "1.2rem" }}>🛡️</span>
          <div>
            <div className="section-title" style={{ fontSize: "1rem" }}>Data Quality Check Passed</div>
            <div className="section-subtitle">
              All {stats?.cleanCount ?? "uploaded"} rows passed email, phone, and duplicate checks.
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section-card">
      <div className="section-header" style={{ flexWrap: "wrap" }}>
        <div className="section-icon" style={{ background: "linear-gradient(135deg, #ffb547 0%, #ff5050 100%)" }}>
          🛡️
        </div>
        <div style={{ flex: 1 }}>
          <div className="section-title">Data Quality & Duplicate Report</div>
          <div className="section-subtitle">
            {errors.length} row{errors.length !== 1 ? "s" : ""} excluded from clean export
            {stats?.duplicateCount ? ` (${stats.duplicateCount} duplicate${stats.duplicateCount !== 1 ? "s" : ""})` : ""}
          </div>
        </div>
        {importId && (
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: "8px 14px", fontSize: "0.8rem" }}
            disabled={downloading}
            onClick={handleDownloadErrors}
          >
            {downloading ? "Exporting…" : "⬇ Download Error Report CSV"}
          </button>
        )}
      </div>

      {downloadError && (
        <div className="error-banner">
          <span className="error-icon">⚠️</span>
          <span>{downloadError}</span>
          <button className="error-close" type="button" onClick={() => setDownloadError(null)}>✕</button>
        </div>
      )}

      <div className="table-container">
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: "64px" }}>Row #</th>
              <th>Field</th>
              <th>Error Code</th>
              <th>Reason</th>
            </tr>
          </thead>
          <tbody>
            {errors.map((err, idx) => (
              <tr key={err.id || idx}>
                <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.78rem" }}>{err.rowIndex}</td>
                <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem", color: "var(--accent-amber)" }}>
                  {err.field || "—"}
                </td>
                <td>
                  <span
                    style={{
                      display: "inline-block",
                      padding: "2px 10px",
                      borderRadius: "999px",
                      fontSize: "0.72rem",
                      fontWeight: 600,
                      background: "rgba(255,80,80,0.12)",
                      border: "1px solid rgba(255,80,80,0.3)",
                      color: "#ff8080",
                    }}
                  >
                    {err.errorCode}
                  </span>
                </td>
                <td>{err.message}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default ErrorReportTable;
