import { useEffect, useState } from "react";
import api, { getApiErrorMessage } from "../api/api";

function ImportHistory({ refreshKey, onSelectImport, activeImportId }) {
  const [imports, setImports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openingId, setOpeningId] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    const fetchHistory = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get("/imports");
        if (!cancelled) {
          setImports(res.data.imports || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, "Failed to load import history."));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchHistory();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const handleOpenImport = async (imp) => {
    setOpeningId(imp.id);
    setError(null);
    try {
      const [detailsRes, recordsRes, errorsRes] = await Promise.all([
        api.get(`/imports/${imp.id}`),
        api.get(`/imports/${imp.id}/records`, { params: { page: 1, limit: 10 } }),
        api.get(`/imports/${imp.id}/errors`),
      ]);
      const details = detailsRes.data.import;

      const fieldMapping = {};
      for (const m of details.mappings || []) {
        fieldMapping[m.sourceHeader] = m.targetField;
      }

      onSelectImport({
        importId: details.id,
        filename: details.filename,
        mapping: {
          fieldMapping,
          details: details.mappings || [],
        },
        errors: errorsRes.data.errors || [],
        stats: {
          totalRows: details.totalRows,
          cleanCount: details.cleanCount,
          errorCount: details.errorCount,
          duplicateCount: details.duplicateCount,
        },
        initialRecordsPage: recordsRes.data,
      });
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load import details."));
    } finally {
      setOpeningId(null);
    }
  };

  if (loading && imports.length === 0) {
    return (
      <div className="section-card">
        <div className="section-header" style={{ marginBottom: 0 }}>
          <div className="section-icon">🗂️</div>
          <div>
            <div className="section-title">Import History</div>
            <div className="section-subtitle">Loading your saved imports…</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="section-card">
      <div className="section-header">
        <div className="section-icon">🗂️</div>
        <div style={{ flex: 1 }}>
          <div className="section-title">Import History</div>
          <div className="section-subtitle">
            {imports.length === 0
              ? "Your completed imports will appear here"
              : `${imports.length} saved import${imports.length !== 1 ? "s" : ""}`}
          </div>
        </div>
      </div>

      {error && (
        <div className="error-banner">
          <span className="error-icon">⚠️</span>
          <span>{error}</span>
          <button className="error-close" type="button" onClick={() => setError(null)}>
            ✕
          </button>
        </div>
      )}

      {imports.length === 0 ? (
        <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", textAlign: "center", padding: "12px 0" }}>
          No imports yet. Upload a CSV or try the sample file above to get started.
        </p>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>File</th>
                <th>Status</th>
                <th>Rows</th>
                <th>Date</th>
                <th style={{ textAlign: "right" }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {imports.map((imp) => {
                const isCompleted = imp.status === "completed";
                const isCurrent = imp.id === activeImportId;
                return (
                  <tr key={imp.id}>
                    <td style={{ fontFamily: "var(--font-mono)", fontSize: "0.8rem" }}>
                      {imp.filename}
                    </td>
                    <td>
                      <span
                        style={{
                          display: "inline-block",
                          padding: "2px 10px",
                          borderRadius: "999px",
                          fontSize: "0.72rem",
                          fontWeight: 600,
                          textTransform: "capitalize",
                          background: isCompleted
                            ? "rgba(0,229,160,0.12)"
                            : "rgba(255,181,71,0.12)",
                          color: isCompleted ? "var(--accent-green)" : "var(--accent-amber)",
                          border: `1px solid ${
                            isCompleted ? "rgba(0,229,160,0.3)" : "rgba(255,181,71,0.3)"
                          }`,
                        }}
                      >
                        {imp.status}
                      </span>
                    </td>
                    <td>{imp.totalRows}</td>
                    <td style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                      {new Date(imp.createdAt).toLocaleString()}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {isCompleted ? (
                        <button
                          type="button"
                          className="btn btn-ghost"
                          style={{ padding: "4px 12px", fontSize: "0.78rem" }}
                          disabled={openingId === imp.id || isCurrent}
                          onClick={() => handleOpenImport(imp)}
                        >
                          {openingId === imp.id
                            ? "Opening…"
                            : isCurrent
                            ? "Viewing"
                            : "View"}
                        </button>
                      ) : (
                        <span style={{ fontSize: "0.75rem", color: "var(--text-muted)" }}>
                          Preview only
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default ImportHistory;
