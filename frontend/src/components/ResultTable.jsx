import { useEffect, useState } from "react";
import api, { getApiErrorMessage } from "../api/api";

const CRM_COLUMNS = [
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
];

const PAGE_SIZE = 10;

function ResultTable({ importId, initialRecords, initialPageData }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [records, setRecords] = useState(
    initialPageData?.records || (initialRecords || []).slice(0, PAGE_SIZE)
  );
  const [total, setTotal] = useState(
    initialPageData?.total ?? (initialRecords ? initialRecords.length : 0)
  );
  const [totalPages, setTotalPages] = useState(
    initialPageData?.totalPages ?? Math.max(1, Math.ceil((initialRecords?.length || 0) / PAGE_SIZE))
  );
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(null);
  const [error, setError] = useState(null);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Server-side search & pagination when importId is present
  useEffect(() => {
    if (!importId) return;
    let cancelled = false;

    const fetchPage = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get(`/imports/${importId}/records`, {
          params: {
            search: debouncedSearch,
            page: currentPage,
            limit: PAGE_SIZE,
          },
        });
        if (!cancelled) {
          setRecords(res.data.records || []);
          setTotal(res.data.total ?? 0);
          setTotalPages(res.data.totalPages ?? 1);
        }
      } catch (err) {
        if (!cancelled) {
          setError(getApiErrorMessage(err, "Failed to load records."));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchPage();
    return () => {
      cancelled = true;
    };
  }, [importId, debouncedSearch, currentPage]);

  const handleExport = async (format) => {
    if (!importId) return;
    setExporting(format);
    setError(null);
    try {
      const res = await api.get(`/imports/${importId}/export`, {
        params: { format },
        responseType: "blob",
      });
      const blob = new Blob([res.data], {
        type: format === "json" ? "application/json" : "text/csv;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `leadflow-export.${format}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(getApiErrorMessage(err, `Failed to export ${format.toUpperCase()}.`));
    } finally {
      setExporting(null);
    }
  };

  return (
    <div className="section-card">
      <div className="section-header" style={{ flexWrap: "wrap" }}>
        <div className="section-icon" style={{ background: "linear-gradient(135deg, #00e5a0 0%, #4f8ef7 100%)" }}>
          ✅
        </div>
        <div style={{ flex: 1 }}>
          <div className="section-title">Standard CRM Records</div>
          <div className="section-subtitle">
            {total} record{total !== 1 ? "s" : ""} {debouncedSearch ? "matched" : "saved"}
          </div>
        </div>
        {importId && (
          <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: "8px 14px", fontSize: "0.8rem" }}
              disabled={exporting !== null}
              onClick={() => handleExport("csv")}
            >
              {exporting === "csv" ? "Exporting…" : "⬇ Export CSV"}
            </button>
            <button
              type="button"
              className="btn btn-ghost"
              style={{ padding: "8px 14px", fontSize: "0.8rem" }}
              disabled={exporting !== null}
              onClick={() => handleExport("json")}
            >
              {exporting === "json" ? "Exporting…" : "⬇ Export JSON"}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="error-banner">
          <span className="error-icon">⚠️</span>
          <span>{error}</span>
          <button className="error-close" type="button" onClick={() => setError(null)}>✕</button>
        </div>
      )}

      {/* Stats + Search row */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px", flexWrap: "wrap" }}>
        <div className="stats-row" style={{ flex: 1, minWidth: "240px", marginBottom: 0 }}>
          <div className="stat-card">
            <div className="stat-value">{total.toLocaleString()}</div>
            <div className="stat-label">{debouncedSearch ? "Matched" : "Records"}</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{CRM_COLUMNS.length}</div>
            <div className="stat-label">CRM Fields</div>
          </div>
        </div>

        {/* Search */}
        <div style={{ position: "relative", minWidth: "220px" }}>
          <span style={{
            position: "absolute", left: "12px", top: "50%", transform: "translateY(-50%)",
            color: "var(--text-muted)", fontSize: "0.85rem", pointerEvents: "none"
          }}>🔍</span>
          <input
            type="text"
            placeholder="Search records…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            style={{
              width: "100%",
              padding: "8px 12px 8px 36px",
              background: "rgba(255,255,255,0.05)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-md)",
              color: "var(--text-primary)",
              fontSize: "0.85rem",
              fontFamily: "var(--font-sans)",
              outline: "none",
              transition: "border-color var(--transition-fast)",
            }}
            onFocus={(e) => e.target.style.borderColor = "var(--accent-blue)"}
            onBlur={(e) => e.target.style.borderColor = "var(--border-subtle)"}
          />
        </div>
      </div>

      {/* Table */}
      <div className="table-container" style={{ opacity: loading ? 0.65 : 1, transition: "opacity 150ms" }}>
        <table className="data-table">
          <thead>
            <tr>
              <th style={{ width: "48px", textAlign: "center", color: "var(--text-muted)" }}>#</th>
              {CRM_COLUMNS.map((header) => (
                <th key={header}>{header}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {records.length === 0 ? (
              <tr>
                <td
                  colSpan={CRM_COLUMNS.length + 1}
                  style={{ textAlign: "center", color: "var(--text-muted)", padding: "32px", fontStyle: "italic" }}
                >
                  {loading ? "Loading records…" : "No records match your search."}
                </td>
              </tr>
            ) : (
              records.map((record, index) => (
                <tr key={record.id || index}>
                  <td style={{ textAlign: "center", color: "var(--text-muted)", fontSize: "0.75rem", fontFamily: "var(--font-mono)" }}>
                    {record.rowIndex || (currentPage - 1) * PAGE_SIZE + index + 1}
                  </td>
                  {CRM_COLUMNS.map((header) => (
                    <td key={header} title={record[header]}>
                      {record[header] !== undefined && record[header] !== ""
                        ? record[header]
                        : <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>—</span>
                      }
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{
          display: "flex", alignItems: "center", justifyContent: "center",
          gap: "8px", marginTop: "16px", flexWrap: "wrap"
        }}>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: "6px 14px", fontSize: "0.8rem" }}
            disabled={currentPage === 1 || loading}
            onClick={() => setCurrentPage((p) => p - 1)}
          >
            ← Prev
          </button>

          {(() => {
            const windowSize = 5;
            const half = Math.floor(windowSize / 2);
            let start = Math.max(1, currentPage - half);
            let end = Math.min(totalPages, start + windowSize - 1);
            if (end - start + 1 < windowSize) {
              start = Math.max(1, end - windowSize + 1);
            }
            const pages = [];
            for (let p = start; p <= end; p++) pages.push(p);
            return (
              <>
                {start > 1 && <span style={{ color: "var(--text-muted)" }}>…</span>}
                {pages.map((page) => (
                  <button
                    key={page}
                    type="button"
                    className="btn"
                    disabled={loading}
                    style={{
                      padding: "6px 12px",
                      fontSize: "0.8rem",
                      background: currentPage === page ? "var(--gradient-primary)" : "var(--bg-card)",
                      border: currentPage === page ? "none" : "1px solid var(--border-subtle)",
                      color: currentPage === page ? "#fff" : "var(--text-secondary)",
                      boxShadow: currentPage === page ? "var(--shadow-glow)" : "none",
                      minWidth: "36px",
                    }}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                ))}
                {end < totalPages && <span style={{ color: "var(--text-muted)" }}>…</span>}
              </>
            );
          })()}

          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: "6px 14px", fontSize: "0.8rem" }}
            disabled={currentPage === totalPages || loading}
            onClick={() => setCurrentPage((p) => p + 1)}
          >
            Next →
          </button>

          <span style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginLeft: "8px" }}>
            Page {currentPage} of {totalPages}
          </span>
        </div>
      )}
    </div>
  );
}

export default ResultTable;
