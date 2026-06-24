"use client";

import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clipboard,
  FileText,
  Loader2,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Upload,
  Zap
} from "lucide-react";
import { ChangeEvent, FormEvent, useMemo, useState } from "react";

type Severity = "Critical" | "High" | "Medium" | "Low" | "Informational";

type Detection = {
  type: "Brute force attempts" | "Port scanning" | "Failed logins" | "Unusual traffic" | "Other suspicious activity";
  severity: Severity;
  confidence: number;
  plainEnglish: string;
  evidence: string[];
  affectedAssets: string[];
  recommendedActions: string[];
};

type AnalysisResult = {
  executiveSummary: string;
  riskLevel: Severity;
  suspiciousActivity: Detection[];
  notablePatterns: string[];
  trafficStats: Array<{ label: string; value: string }>;
  timeline: Array<{ time: string; event: string; severity: Severity }>;
  immediateActions: string[];
  followUpQuestions: string[];
};

const sampleLogs = `Jun 24 10:14:03 firewall deny TCP 203.0.113.88:54602 -> 10.0.0.12:22 reason=policy
Jun 24 10:14:07 firewall deny TCP 203.0.113.88:54605 -> 10.0.0.12:22 reason=policy
Jun 24 10:14:13 firewall deny TCP 203.0.113.88:54611 -> 10.0.0.12:22 reason=policy
Jun 24 10:14:20 sshd[9042]: Failed password for admin from 203.0.113.88 port 54619 ssh2
Jun 24 10:14:26 sshd[9047]: Failed password for root from 203.0.113.88 port 54628 ssh2
Jun 24 10:16:02 firewall deny TCP 198.51.100.44:42111 -> 10.0.0.8:21 reason=policy
Jun 24 10:16:03 firewall deny TCP 198.51.100.44:42112 -> 10.0.0.8:22 reason=policy
Jun 24 10:16:04 firewall deny TCP 198.51.100.44:42113 -> 10.0.0.8:23 reason=policy
Jun 24 10:16:05 firewall deny TCP 198.51.100.44:42114 -> 10.0.0.8:25 reason=policy
Jun 24 10:18:41 firewall allow UDP 10.0.0.22:53014 -> 8.8.8.8:53 bytes=114
Jun 24 10:21:02 firewall allow TCP 10.0.0.42:49302 -> 185.199.108.133:443 bytes=13899432`;

function severityScore(severity: Severity) {
  return {
    Critical: 5,
    High: 4,
    Medium: 3,
    Low: 2,
    Informational: 1
  }[severity];
}

function copyAnalysis(result: AnalysisResult) {
  const text = [
    `Risk level: ${result.riskLevel}`,
    result.executiveSummary,
    "",
    "Suspicious activity:",
    ...result.suspiciousActivity.map(
      (item) =>
        `- ${item.type} (${item.severity}, ${item.confidence}% confidence): ${item.plainEnglish}`
    ),
    "",
    "Immediate actions:",
    ...result.immediateActions.map((action) => `- ${action}`)
  ].join("\n");

  navigator.clipboard?.writeText(text);
}

function formatConfidence(value: number) {
  const normalized = value <= 1 ? value * 100 : value;
  return `${Math.round(normalized)}% confidence`;
}

export default function Home() {
  const [logs, setLogs] = useState("");
  const [fileName, setFileName] = useState("");
  const [environment, setEnvironment] = useState("Small business firewall");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const logStats = useMemo(() => {
    const lines = logs.split(/\r?\n/).filter((line) => line.trim()).length;
    const size = new Blob([logs]).size;
    return {
      lines,
      size: size > 1024 ? `${(size / 1024).toFixed(1)} KB` : `${size} B`
    };
  }, [logs]);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setFileName(file.name);
    setError("");
    const text = await file.text();
    setLogs(text.slice(0, 120000));
    event.target.value = "";
  }

  async function analyzeLogs(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logs, fileName, environment })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to analyze these logs.");
      }

      setResult(data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="shell">
      <section className="topbar">
        <div>
          <p className="eyebrow">Cybersecurity log analyzer</p>
          <h1>Firewall logs, translated.</h1>
        </div>
        <div className="status-pill">
          <ShieldCheck size={16} />
          <span>{logStats.lines || 0} log lines loaded</span>
        </div>
      </section>

      <section className="workspace">
        <form className="panel input-panel" onSubmit={analyzeLogs}>
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Upload</p>
              <h2>Firewall log source</h2>
            </div>
            <button className="ghost-button" type="button" onClick={() => setLogs(sampleLogs)}>
              <Zap size={16} />
              Sample
            </button>
          </div>

          <label className="file-drop">
            <Upload size={24} />
            <span>{fileName || "Upload .log, .txt, or .csv"}</span>
            <input accept=".log,.txt,.csv,text/plain,text/csv" type="file" onChange={handleFile} />
          </label>

          <div className="field-grid">
            <label>
              <span>Environment</span>
              <select value={environment} onChange={(event) => setEnvironment(event.target.value)}>
                <option>Small business firewall</option>
                <option>Home lab</option>
                <option>Cloud security group</option>
                <option>Enterprise edge firewall</option>
                <option>VPN gateway</option>
              </select>
            </label>
            <div className="mini-stats">
              <div>
                <span>Lines</span>
                <strong>{logStats.lines}</strong>
              </div>
              <div>
                <span>Size</span>
                <strong>{logStats.size}</strong>
              </div>
            </div>
          </div>

          <label>
            <span>Log contents</span>
            <textarea
              value={logs}
              onChange={(event) => setLogs(event.target.value)}
              placeholder="Paste firewall, SSH, VPN, IDS, or access logs here..."
              rows={16}
            />
          </label>

          {error ? (
            <div className="error-box">
              <AlertCircleIcon />
              <span>{error}</span>
            </div>
          ) : null}

          <button className="primary-button" disabled={loading || !logs.trim()} type="submit">
            {loading ? <Loader2 className="spin" size={18} /> : <Radar size={18} />}
            Analyze suspicious activity
          </button>
        </form>

        <section className="panel output-panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">AI analysis</p>
              <h2>Plain-English security report</h2>
            </div>
            {result ? (
              <button className="ghost-button" type="button" onClick={() => copyAnalysis(result)}>
                <Clipboard size={16} />
                Copy
              </button>
            ) : null}
          </div>

          {result ? <SecurityReport result={result} /> : <EmptyState />}
        </section>
      </section>
    </main>
  );
}

function SecurityReport({ result }: { result: AnalysisResult }) {
  const sortedActivity = [...result.suspiciousActivity].sort(
    (a, b) => severityScore(b.severity) - severityScore(a.severity)
  );

  return (
    <div className="result-stack">
      <article className={`risk-banner severity-${result.riskLevel.toLowerCase()}`}>
        <div>
          <div className="result-label">
            <ShieldAlert size={16} />
            Overall risk
          </div>
          <h3>{result.riskLevel}</h3>
        </div>
        <p>{result.executiveSummary}</p>
      </article>

      <div className="stat-grid">
        {result.trafficStats.map((stat) => (
          <article className="metric" key={`${stat.label}-${stat.value}`}>
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </article>
        ))}
      </div>

      <ListBlock icon={<CheckCircle2 size={16} />} title="Immediate actions" items={result.immediateActions} />

      <section className="activity-list">
        {sortedActivity.map((activity) => (
          <article className="result-block" key={`${activity.type}-${activity.plainEnglish}`}>
            <div className="activity-heading">
              <div>
                <div className="result-label">
                  <AlertTriangle size={16} />
                  {activity.type}
                </div>
                <h3>{activity.severity}</h3>
              </div>
              <span className="confidence">{formatConfidence(activity.confidence)}</span>
            </div>
            <p>{activity.plainEnglish}</p>
            <DetailGrid title="Evidence" items={activity.evidence} />
            <DetailGrid title="Affected assets" items={activity.affectedAssets} />
            <DetailGrid title="Recommended actions" items={activity.recommendedActions} />
          </article>
        ))}
      </section>

      <div className="two-column">
        <ListBlock icon={<BarChart3 size={16} />} title="Notable patterns" items={result.notablePatterns} />
        <Timeline items={result.timeline} />
      </div>

      <ListBlock icon={<FileText size={16} />} title="Questions for follow-up" items={result.followUpQuestions} />
    </div>
  );
}

function DetailGrid({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) {
    return null;
  }

  return (
    <div className="detail-grid">
      <span>{title}</span>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function ListBlock({ icon, title, items }: { icon: React.ReactNode; title: string; items: string[] }) {
  return (
    <article className="result-block">
      <div className="result-label">
        {icon}
        {title}
      </div>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </article>
  );
}

function Timeline({ items }: { items: AnalysisResult["timeline"] }) {
  return (
    <article className="result-block">
      <div className="result-label">Timeline</div>
      <div className="timeline">
        {items.map((item) => (
          <div key={`${item.time}-${item.event}`}>
            <span className={`dot severity-${item.severity.toLowerCase()}`} />
            <time>{item.time}</time>
            <p>{item.event}</p>
          </div>
        ))}
      </div>
    </article>
  );
}

function EmptyState() {
  return (
    <div className="empty-state">
      <ShieldCheck size={38} />
      <h3>Your security report will appear here</h3>
      <p>
        Upload or paste firewall logs to detect brute force attempts, port scanning, failed logins,
        and unusual traffic patterns in plain English.
      </p>
    </div>
  );
}

function AlertCircleIcon() {
  return <AlertTriangle size={18} />;
}
