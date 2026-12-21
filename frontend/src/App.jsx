import { useEffect, useState } from "react";
import api, { TOKEN_STORAGE_KEY } from "./api/api";
import AuthPanel from "./components/AuthPanel";
import UploadForm from "./components/UploadForm";
import PreviewTable from "./components/PreviewTable";
import ImportButton from "./components/ImportButton";
import MappingTable from "./components/MappingTable";
import ErrorReportTable from "./components/ErrorReportTable";
import ResultTable from "./components/ResultTable";
import ImportHistory from "./components/ImportHistory";

// Step definition
const STEPS = [
  { id: 1, label: "Upload",  icon: "📂" },
  { id: 2, label: "Preview", icon: "👁️" },
  { id: 3, label: "Import",  icon: "⚡" },
  { id: 4, label: "Results", icon: "✅" },
];

function getActiveStep(previewData, isImporting, importResult) {
  if (importResult)  return 4;
  if (isImporting)   return 3;
  if (previewData)   return 2;
  return 1;
}

function App() {
  const [user, setUser]                   = useState(null);
  const [authChecking, setAuthChecking]   = useState(() => Boolean(localStorage.getItem(TOKEN_STORAGE_KEY)));
  const [previewData, setPreviewData]     = useState(null);
  const [isImporting, setIsImporting]     = useState(false);
  const [importResult, setImportResult]   = useState(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);

  useEffect(() => {
    const token = localStorage.getItem(TOKEN_STORAGE_KEY);
    if (!token) {
      return;
    }

    api
      .get("/auth/me")
      .then((res) => setUser(res.data.user))
      .catch(() => {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
        setUser(null);
      })
      .finally(() => setAuthChecking(false));
  }, []);

  const activeStep = getActiveStep(previewData, isImporting, importResult);

  const handleReset = () => {
    setPreviewData(null);
    setIsImporting(false);
    setImportResult(null);
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setUser(null);
    handleReset();
  };

  const handleImportComplete = (result) => {
    setImportResult(result);
    setHistoryRefreshKey((k) => k + 1);
  };

  const handleSelectHistoryImport = (selected) => {
    setPreviewData(null);
    setIsImporting(false);
    setImportResult(selected);
  };

  return (
    <>
      {/* Ambient background */}
      <div className="app-bg" />

      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <div className="navbar-logo">🚀</div>
          <span className="navbar-title">LeadFlow AI</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <span className="navbar-badge">Powered by Gemini</span>
          {user && (
            <span
              style={{
                fontSize: "0.78rem",
                color: "var(--text-secondary)",
                padding: "4px 10px",
                borderRadius: "999px",
                background: "var(--bg-card)",
                border: "1px solid var(--border-subtle)",
              }}
            >
              {user.isDemo ? "⚡ Demo" : `👤 ${user.name}`}
            </span>
          )}
          {(previewData || importResult) && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleReset}
              style={{ padding: "6px 14px", fontSize: "0.8rem" }}
            >
              ↩ New Import
            </button>
          )}
          {user && (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={handleLogout}
              style={{ padding: "6px 14px", fontSize: "0.8rem" }}
            >
              Sign Out
            </button>
          )}
        </div>
      </nav>

      {/* Main content */}
      <div className="app-wrapper">
        {/* Hero */}
        <section className="hero">
          <div className="hero-eyebrow">
            <span className="hero-eyebrow-dot" />
            AI-Powered CRM Import Platform
          </div>
          <h1 className="hero-title">
            Transform Your CSV Data <br />
            <span className="hero-title-gradient">Instantly with AI</span>
          </h1>
          <p className="hero-subtitle">
            Upload any CSV file and let Google Gemini AI automatically map your
            columns to a standardized CRM schema — persisted in PostgreSQL with
            reviewable mapping and clean exports.
          </p>
        </section>

        {authChecking ? (
          <div className="section-card" style={{ textAlign: "center", padding: "32px" }}>
            <span className="spinner" style={{ marginRight: "10px" }} />
            Restoring session…
          </div>
        ) : !user ? (
          <AuthPanel onAuthSuccess={(loggedInUser) => setUser(loggedInUser)} />
        ) : (
          <>
            {/* Stepper */}
            <div className="stepper">
              {STEPS.map((step, i) => {
                const isDone   = activeStep > step.id;
                const isActive = activeStep === step.id;

                return (
                  <div className="step" key={step.id}>
                    <div className="step-item">
                      <div className={`step-circle ${isDone ? "done" : isActive ? "active" : ""}`}>
                        {isDone ? "✓" : step.icon}
                      </div>
                      <span className={`step-label ${isDone ? "done" : isActive ? "active" : ""}`}>
                        {step.label}
                      </span>
                    </div>
                    {i < STEPS.length - 1 && (
                      <div className={`step-connector ${isDone ? "done" : isActive ? "active" : ""}`} />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Upload Section */}
            {!importResult && (
              <UploadForm
                setPreviewData={(data) => {
                  setPreviewData(data);
                  setHistoryRefreshKey((k) => k + 1);
                }}
                previewData={previewData}
              />
            )}

            {/* Preview + Import */}
            {previewData && !importResult && (
              <>
                <PreviewTable previewData={previewData} />
                <ImportButton
                  importId={previewData.importId}
                  setImportResult={handleImportComplete}
                  onLoadingChange={setIsImporting}
                />
              </>
            )}

            {/* Results */}
            {importResult && (
              <>
                <div className="success-banner">
                  <span>🎉</span>
                  Import complete{importResult.filename ? ` (${importResult.filename})` : ""}! AI mapped your CSV to the standard CRM schema.
                </div>
                <MappingTable
                  key={`${importResult.importId}-${JSON.stringify(importResult.mapping?.fieldMapping || {})}`}
                  importId={importResult.importId}
                  mapping={importResult.mapping}
                  onMappingUpdated={(updated) => {
                    setImportResult((prev) => ({
                      ...prev,
                      mapping: updated.mapping,
                      records: updated.records,
                      errors: updated.errors,
                      stats: updated.stats,
                      initialPageData: null,
                    }));
                    setHistoryRefreshKey((k) => k + 1);
                  }}
                />
                <ErrorReportTable
                  importId={importResult.importId}
                  errors={importResult.errors}
                  stats={importResult.stats}
                />
                <ResultTable
                  key={`${importResult.importId}-${importResult.stats?.cleanCount ?? ""}`}
                  importId={importResult.importId}
                  initialRecords={importResult.records}
                  initialPageData={importResult.initialPageData}
                />
              </>
            )}

            {/* Import History */}
            <ImportHistory
              refreshKey={historyRefreshKey}
              onSelectImport={handleSelectHistoryImport}
              activeImportId={importResult?.importId}
            />
          </>
        )}

        {/* Footer */}
        <footer className="footer">
          <p>
            Built by <a href="https://github.com/nithin-code-web" target="_blank" rel="noreferrer">Nithin Budime</a>
            <span className="footer-divider">·</span>
            Powered by <a href="https://ai.google.dev" target="_blank" rel="noreferrer">Google Gemini</a>
            <span className="footer-divider">·</span>
            LeadFlow AI © {new Date().getFullYear()}
          </p>
        </footer>
      </div>
    </>
  );
}

export default App;
