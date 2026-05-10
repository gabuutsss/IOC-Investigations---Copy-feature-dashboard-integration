import { useState, useEffect } from "react";
import axios from "axios";
import "./App.css";

const API_BASE = "http://127.0.0.1:8000";

// ==============================
// Helper: Donut chart SVG
// ==============================
function DonutChart({ malicious, total, color }) {
  const r = 30;
  const circ = 2 * Math.PI * r;
  const ratio = total > 0 ? malicious / total : 0;
  const dash = ratio * circ;

  return (
    <svg viewBox="0 0 80 80">
      <circle className="donut-bg" cx="40" cy="40" r={r} />
      <circle
        className="donut-fill"
        cx="40" cy="40" r={r}
        stroke={color || (ratio > 0.3 ? "var(--malicious)" : ratio > 0.05 ? "var(--suspicious)" : "var(--harmless)")}
        strokeDasharray={`${dash} ${circ - dash}`}
      />
    </svg>
  );
}

// ==============================
// VirusTotal Panel
// ==============================
function VTPanel({ data }) {
  if (!data || Object.keys(data).length === 0) {
    return <div className="otx-empty">No VirusTotal data available.</div>;
  }

  const { malicious = 0, suspicious = 0, harmless = 0, undetected = 0, malware_family = [] } = data;
  const total = malicious + suspicious + harmless + undetected;
  const detected = malicious + suspicious;
  const pct = (v) => total > 0 ? `${((v / total) * 100).toFixed(1)}%` : "0%";

  const donutColor =
    malicious > 10 ? "var(--malicious)" :
    malicious > 2  ? "var(--suspicious)" :
    malicious > 0  ? "var(--suspicious)" : "var(--harmless)";

  return (
    <div className="vt-panel">
      {/* Detection header */}
      <div className="vt-detection-header">
        <div className="vt-gauge-wrapper">
          <div className="vt-donut">
            <DonutChart malicious={detected} total={total} color={donutColor} />
            <div className="vt-donut-label">
              <span className="donut-count" style={{ color: donutColor }}>{detected}</span>
              <span className="donut-total">/{total}</span>
            </div>
          </div>
          <div className="vt-ratio-text">
            <div className="vt-ratio-big" style={{ color: donutColor }}>
              {detected}/{total}
            </div>
            <div className="vt-ratio-label">security vendors flagged this</div>
          </div>
        </div>
      </div>

      {/* Segmented bar */}
      <div className="vt-bar-track">
        <div className="vt-bar-seg seg-malicious"  style={{ width: pct(malicious) }} />
        <div className="vt-bar-seg seg-suspicious" style={{ width: pct(suspicious) }} />
        <div className="vt-bar-seg seg-harmless"   style={{ width: pct(harmless) }} />
        <div className="vt-bar-seg seg-undetected" style={{ width: pct(undetected) }} />
      </div>

      {/* Stats grid */}
      <div className="vt-stats-grid">
        <div className="vt-stat-box malicious">
          <div className="vt-stat-count">{malicious}</div>
          <div className="vt-stat-label">Malicious</div>
        </div>
        <div className="vt-stat-box suspicious">
          <div className="vt-stat-count">{suspicious}</div>
          <div className="vt-stat-label">Suspicious</div>
        </div>
        <div className="vt-stat-box harmless">
          <div className="vt-stat-count">{harmless}</div>
          <div className="vt-stat-label">Harmless</div>
        </div>
        <div className="vt-stat-box undetected">
          <div className="vt-stat-count">{undetected}</div>
          <div className="vt-stat-label">Undetected</div>
        </div>
      </div>

      {/* Malware families */}
      {malware_family.length > 0 && (
        <div>
          <div className="section-label">Popular Threat Names</div>
          <div className="vt-malware-families">
            {malware_family.map((f, i) => (
              <span key={i} className="family-tag">{f}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ==============================
// OTX AlienVault Panel
// ==============================
function OTXPanel({ data }) {
  const [otxTab, setOtxTab] = useState("overview");

  if (!data || Object.keys(data).length === 0) {
    return <div className="otx-empty">No OTX data available.</div>;
  }

  const {
    pulse_count    = 0,
    tags           = [],
    malware_families = [],
    passive_dns    = [],
    url_list       = [],
    related_files  = [],
  } = data;

  const threatLevel = pulse_count >= 10 ? "High" : pulse_count >= 3 ? "Medium" : pulse_count >= 1 ? "Low" : "None";
  const threatColor =
    pulse_count >= 10 ? "var(--malicious)" :
    pulse_count >= 3  ? "var(--suspicious)" :
    pulse_count >= 1  ? "var(--harmless)" : "var(--text-muted)";
  const barPct = Math.min(pulse_count * 4, 100);

  const otxTabs = [
    { id: "overview", label: "Overview",    count: null },
    { id: "dns",      label: "Passive DNS", count: passive_dns.length },
    { id: "urls",     label: "URLs",        count: url_list.length },
    { id: "files",    label: "Files",       count: related_files.length },
  ];

  const fmtDate = (d) => {
    if (!d) return "—";
    return d.split("T")[0];
  };

  return (
    <div className="otx-panel">
      {/* Summary metrics row */}
      <div className="otx-summary-row">
        <div className="otx-metric-card">
          <div className="otx-metric-num">{pulse_count}</div>
          <div className="otx-metric-label">Pulses</div>
        </div>
        <div className="otx-metric-card">
          <div className="otx-metric-num" style={{ color: "var(--ai-purple)" }}>{passive_dns.length}</div>
          <div className="otx-metric-label">Passive DNS</div>
        </div>
        <div className="otx-metric-card">
          <div className="otx-metric-num" style={{ color: "var(--otx-teal)" }}>{url_list.length}</div>
          <div className="otx-metric-label">Related URLs</div>
        </div>
        <div className="otx-metric-card">
          <div className="otx-metric-num" style={{ color: "var(--malicious)" }}>{related_files.length}</div>
          <div className="otx-metric-label">Related Files</div>
        </div>
        <div className="otx-metric-card">
          <div className="otx-metric-num" style={{ color: threatColor }}>{threatLevel}</div>
          <div className="otx-metric-label">Threat Level</div>
        </div>
      </div>

      {/* Inner sub-tabs */}
      <div className="otx-inner-tabs">
        {otxTabs.map((t) => (
          <button
            key={t.id}
            className={`otx-inner-tab ${otxTab === t.id ? "otx-inner-tab-active" : ""}`}
            onClick={() => setOtxTab(t.id)}
          >
            {t.label}
            {t.count !== null && (
              <span className="otx-tab-count">{t.count}</span>
            )}
          </button>
        ))}
      </div>

      {/* ---- OVERVIEW ---- */}
      {otxTab === "overview" && (
        <div className="otx-section">
          {/* Pulse bar */}
          <div style={{ marginBottom: 20 }}>
            <div className="section-label">Pulse Intensity</div>
            <div className="abuse-bar-track" style={{ marginTop: 10 }}>
              <div className="abuse-bar-fill" style={{
                width: `${barPct}%`,
                background: `linear-gradient(90deg, var(--otx-teal), #0077b6)`
              }} />
            </div>
            <div className="abuse-bar-labels">
              <span>None</span>
              <span>{pulse_count} pulse{pulse_count !== 1 ? "s" : ""} found</span>
              <span>High (25+)</span>
            </div>
          </div>

          {/* Tags */}
          <div className="otx-tags-area">
            <div className="section-label">Threat Tags ({tags.length})</div>
            {tags.length > 0 ? (
              <div className="otx-tags-wrap">
                {tags.slice(0, 40).map((t, i) => (
                  <span key={i} className="otx-tag">{t}</span>
                ))}
              </div>
            ) : (
              <div className="otx-empty">No tags from pulses.</div>
            )}
          </div>

          {/* Malware families */}
          {malware_families.length > 0 && (
            <div style={{ marginTop: 16 }}>
              <div className="section-label">Malware Families</div>
              <div className="otx-malware-wrap">
                {malware_families.map((m, i) => (
                  <span key={i} className="otx-malware-tag">{m}</span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---- PASSIVE DNS ---- */}
      {otxTab === "dns" && (
        <div className="otx-section">
          {passive_dns.length > 0 ? (
            <div className="otx-table-wrap">
              <table className="otx-table">
                <thead>
                  <tr>
                    <th>Hostname</th>
                    <th>Address</th>
                    <th>Type</th>
                    <th>First Seen</th>
                    <th>Last Seen</th>
                  </tr>
                </thead>
                <tbody>
                  {passive_dns.map((rec, i) => (
                    <tr key={i}>
                      <td className="mono">{rec.hostname || "—"}</td>
                      <td className="mono">{rec.address  || "—"}</td>
                      <td><span className="otx-type-badge">{rec.record_type || "—"}</span></td>
                      <td className="date-cell">{fmtDate(rec.first)}</td>
                      <td className="date-cell">{fmtDate(rec.last)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="otx-empty">No Passive DNS records found.</div>
          )}
        </div>
      )}

      {/* ---- RELATED URLs ---- */}
      {otxTab === "urls" && (
        <div className="otx-section">
          {url_list.length > 0 ? (
            <div className="otx-table-wrap">
              <table className="otx-table">
                <thead>
                  <tr>
                    <th>URL</th>
                    <th>HTTP</th>
                    <th>Domain</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {url_list.map((u, i) => (
                    <tr key={i}>
                      <td className="mono url-cell" title={u.url}>{u.url || "—"}</td>
                      <td>
                        {u.result ? (
                          <span className={`http-code ${String(u.result).startsWith("2") ? "http-ok" : String(u.result).startsWith("3") ? "http-redir" : "http-err"}`}>
                            {u.result}
                          </span>
                        ) : "—"}
                      </td>
                      <td className="mono">{u.domain || "—"}</td>
                      <td className="date-cell">{fmtDate(u.date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="otx-empty">No related URLs found.</div>
          )}
        </div>
      )}

      {/* ---- RELATED FILES ---- */}
      {otxTab === "files" && (
        <div className="otx-section">
          {related_files.length > 0 ? (
            <div className="otx-table-wrap">
              <table className="otx-table">
                <thead>
                  <tr>
                    <th>Hash (SHA256)</th>
                    <th>Type</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {related_files.map((f, i) => (
                    <tr key={i}>
                      <td className="mono hash-cell" title={f.hash}>{f.hash || "—"}</td>
                      <td><span className="otx-type-badge">{f.type || "—"}</span></td>
                      <td className="date-cell">{fmtDate(f.date)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="otx-empty">No related malware files found.</div>
          )}
        </div>
      )}
    </div>
  );
}

// ==============================
// AbuseIPDB Panel
// ==============================
function AbusePanel({ data, iocType }) {
  if (iocType !== "ip") {
    return (
      <div className="abuse-not-ip">
        AbuseIPDB only supports IP addresses. This IOC is a <strong>{iocType}</strong>.
      </div>
    );
  }

  if (!data || Object.keys(data).length === 0) {
    return <div className="otx-empty">No AbuseIPDB data available.</div>;
  }

  const {
    abuse_score = 0,
    country = "N/A",
    isp = "N/A",
    usage_type = "N/A",
    total_reports = 0
  } = data;

  const scoreColor =
    abuse_score >= 75 ? "var(--malicious)" :
    abuse_score >= 30 ? "var(--suspicious)" :
    abuse_score > 0   ? "var(--harmless)" : "var(--text-muted)";

  const r = 38;
  const circ = 2 * Math.PI * r;
  const dash = (abuse_score / 100) * circ;

  return (
    <div className="abuse-panel">
      <div className="abuse-score-section">
        {/* Circular gauge */}
        <div className="abuse-gauge">
          <svg viewBox="0 0 100 100" style={{ transform: "rotate(-90deg)" }}>
            <circle fill="none" stroke="var(--bg-primary)" strokeWidth="10" cx="50" cy="50" r={r} />
            <circle
              fill="none"
              stroke={scoreColor}
              strokeWidth="10"
              cx="50" cy="50" r={r}
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circ - dash}`}
              style={{ transition: "stroke-dasharray 0.6s ease" }}
            />
          </svg>
          <div className="abuse-gauge-label">
            <span className="abuse-score-num" style={{ color: scoreColor }}>{abuse_score}</span>
            <span className="abuse-score-pct">/ 100</span>
          </div>
        </div>

        {/* Details */}
        <div className="abuse-details-grid">
          <div className="abuse-detail-row">
            <span className="abuse-detail-key">Country</span>
            <span className="abuse-detail-val">{country || "N/A"}</span>
          </div>
          <div className="abuse-detail-row">
            <span className="abuse-detail-key">Total Reports</span>
            <span className="abuse-detail-val" style={{ color: total_reports > 0 ? "var(--malicious)" : "inherit" }}>
              {total_reports}
            </span>
          </div>
          <div className="abuse-detail-row">
            <span className="abuse-detail-key">ISP</span>
            <span className="abuse-detail-val">{isp || "N/A"}</span>
          </div>
          <div className="abuse-detail-row">
            <span className="abuse-detail-key">Usage Type</span>
            <span className="abuse-detail-val">{usage_type || "N/A"}</span>
          </div>
        </div>
      </div>

      {/* Confidence bar */}
      <div className="abuse-confidence-bar">
        <div className="section-label">Abuse Confidence Score</div>
        <div className="abuse-bar-track">
          <div
            className="abuse-bar-fill"
            style={{
              width: `${abuse_score}%`,
              background: abuse_score >= 75
                ? "linear-gradient(90deg, var(--suspicious), var(--malicious))"
                : abuse_score >= 30
                ? "linear-gradient(90deg, var(--harmless), var(--suspicious))"
                : "linear-gradient(90deg, var(--harmless), #2ea043)"
            }}
          />
        </div>
        <div className="abuse-bar-labels">
          <span>0% — Clean</span>
          <span style={{ color: scoreColor, fontWeight: 600 }}>{abuse_score}%</span>
          <span>100% — Definite Abuse</span>
        </div>
      </div>
    </div>
  );
}

// ==============================
// AI Analysis Panel
// ==============================
function AIPanel({ data }) {
  if (!data) return <div className="otx-empty">No AI analysis available.</div>;

  const { risk = "UNKNOWN", threat_type = "-", mitre_attack = [], summary = "", recommendation = "" } = data;

  return (
    <div className="ai-panel">
      <div className="ai-risk-header">
        <div>
          <div className="ai-risk-label">AI Risk Assessment</div>
          <div className={`ai-risk-val risk-${risk}`}>{risk}</div>
        </div>
        <div className="ai-threat-type">{threat_type}</div>
      </div>

      {summary && (
        <div className="ai-summary-box">{summary}</div>
      )}

      {mitre_attack.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          <div className="section-label">MITRE ATT&amp;CK Techniques</div>
          <div className="ai-mitre-list">
            {mitre_attack.map((m, i) => (
              <div key={i} className="mitre-item">
                <span className="mitre-id">{m.id}</span>
                <span className="mitre-name">{m.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {recommendation && (
        <div className="ai-recommendation">
          <div className="ai-rec-title">⚡ Recommended Action</div>
          {recommendation}
        </div>
      )}
    </div>
  );
}

// ==============================
// Single IOC Result Card
// ==============================
function IOCCard({ item }) {
  const [activeTab, setActiveTab] = useState("vt");

  const typeClass = {
    ip: "type-ip",
    domain: "type-domain",
    url: "type-url",
    hash: "type-hash"
  }[item.type] || "type-domain";

  const verdictClass = `verdict-${item.verdict || "UNKNOWN"}`;

  const tabs = [
    { id: "vt",    label: "VirusTotal",    dot: "dot-vt",    active: "active-vt" },
    { id: "otx",   label: "AlienVault OTX",dot: "dot-otx",   active: "active-otx" },
    { id: "abuse", label: "AbuseIPDB",     dot: "dot-abuse", active: "active-abuse" },
    { id: "ai",    label: "AI Analysis",   dot: "dot-ai",    active: "active-ai" },
  ];

  return (
    <div className="ioc-card">
      {/* Header */}
      <div className="ioc-card-header">
        <div className="ioc-info">
          <span className={`ioc-type-badge ${typeClass}`}>{item.type}</span>
          <span className="ioc-value">{item.ioc}</span>
        </div>
        <div className="ioc-score-area">
          <span className="score-number">Score: {item.score ?? "—"}</span>
          <span className={`score-chip ${verdictClass}`}>{item.verdict || "UNKNOWN"}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs-bar">
        {tabs.map((t) => (
          <button
            key={t.id}
            className={`tab-btn ${activeTab === t.id ? t.active : ""}`}
            onClick={() => setActiveTab(t.id)}
          >
            <span className={`tab-dot ${activeTab === t.id ? t.dot : ""}`} />
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Panels */}
      <div className="tab-panel">
        {activeTab === "vt"    && <VTPanel    data={item.virustotal} />}
        {activeTab === "otx"   && <OTXPanel   data={item.otx} />}
        {activeTab === "abuse" && <AbusePanel data={item.abuseipdb} iocType={item.type} />}
        {activeTab === "ai"    && <AIPanel    data={item.ai_analysis} />}
      </div>
    </div>
  );
}

// ==============================
// Main App
// ==============================
export default function App() {
  const [input, setInput]         = useState("");
  const [results, setResults]     = useState([]);
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState(null);
  const [backendOk, setBackendOk] = useState(null); // null=checking, true=ok, false=down

  // Health check on mount
  useEffect(() => {
    const check = async () => {
      try {
        await axios.get(`${API_BASE}/`, { timeout: 3000 });
        setBackendOk(true);
      } catch {
        setBackendOk(false);
      }
    };
    check();
    const interval = setInterval(check, 15000); // re-check every 15s
    return () => clearInterval(interval);
  }, []);

  const analyze = async () => {
    if (!input.trim()) return;
    setLoading(true);
    setError(null);
    setResults([]);

    try {
      const res = await axios.post(`${API_BASE}/analyze`, {
        input_text: input
      }, { timeout: 60000 }); // 60s timeout for AI analysis
      setResults(res.data);
      setBackendOk(true);
    } catch (e) {
      if (!e.response) {
        // Network error — backend not running
        setBackendOk(false);
        setError(
          "❌ Cannot connect to backend (http://127.0.0.1:8000). " +
          "Pastikan backend sudah dijalankan dengan: python -m uvicorn backend.main:app --reload"
        );
      } else {
        setError(
          `Server error ${e.response.status}: ${
            e.response.data?.detail || JSON.stringify(e.response.data) || e.message
          }`
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.ctrlKey && e.key === "Enter") analyze();
  };

  return (
    <div>
      {/* Navbar */}
      <nav className="navbar">
        <div className="navbar-brand">
          <div className="navbar-logo">🔍</div>
          <div>
            <div className="navbar-title">IOC Investigator</div>
            <div className="navbar-sub">Threat Intelligence Dashboard</div>
          </div>
        </div>
        <div className="navbar-badges">
          <span className="badge-source badge-vt">VirusTotal</span>
          <span className="badge-source badge-otx">AlienVault OTX</span>
          <span className="badge-source badge-abuse">AbuseIPDB</span>
          <span className="badge-source badge-ai">AI Analysis</span>
          <span
            className="badge-source"
            style={{
              color:       backendOk === true ? "var(--harmless)" : backendOk === false ? "var(--malicious)" : "var(--text-muted)",
              borderColor: backendOk === true ? "var(--harmless)" : backendOk === false ? "var(--malicious)" : "var(--border)",
              background:  backendOk === true ? "var(--harmless-bg)" : backendOk === false ? "var(--malicious-bg)" : "transparent",
            }}
          >
            {backendOk === true ? "● Backend Online" : backendOk === false ? "● Backend Offline" : "○ Checking..."}
          </span>
        </div>
      </nav>

      {/* Search Section */}
      <div className="search-section">
        <div className="search-title">Enter Indicators of Compromise (IOC)</div>
        <div className="input-row">
          <textarea
            className="ioc-textarea"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder={"Paste IPs, domains, or URLs — one per line\n\nExample:\n8.8.8.8\nevil-domain.com\nhttp://malware.example.com/payload"}
            rows={5}
          />
          <button className="analyze-btn" onClick={analyze} disabled={loading || !input.trim()}>
            {loading ? (
              <>
                <div className="btn-spinner" />
                Analyzing...
              </>
            ) : (
              <>
                🔎 Analyze
              </>
            )}
          </button>
        </div>
        <div className="search-help">
          Supports: <code>IPv4</code>&nbsp;<code>Domain</code>&nbsp;<code>URL</code> &nbsp;·&nbsp;
          Defanged IOC supported: <code>1.2.3[.]4</code>&nbsp;<code>evil[.]com</code>&nbsp;·&nbsp;
          Press <code>Ctrl+Enter</code> to analyze
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="error-banner">
          <span>⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* Results */}
      {results.length > 0 && (
        <div className="results-area">
          <div className="results-count">
            Showing results for <strong>{results.length}</strong> indicator{results.length !== 1 ? "s" : ""}
          </div>
          {results.map((item, idx) => (
            <IOCCard key={idx} item={item} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && results.length === 0 && !error && (
        <div className="empty-state">
          <div className="empty-icon">🛡️</div>
          <div className="empty-title">No results yet</div>
          <div className="empty-desc">Enter one or more IOCs above and click Analyze</div>
        </div>
      )}
    </div>
  );
}