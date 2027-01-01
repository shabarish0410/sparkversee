"use client";

import { useEffect, useState } from "react";
import { Download, FileSpreadsheet, FileText, Printer, Search } from "lucide-react";
import { tracks } from "@/data/tracks";
import type { RegistrationSummary } from "@/lib/db";

function escapeCsv(value: string | number | null | undefined): string {
  const str = String(value ?? "");
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function EventRegistrationsPanel({
  assignedTrackId = "all",
  onStatus,
}: {
  assignedTrackId?: string;
  onStatus: (msg: string, isError?: boolean) => void;
}) {
  const [registrations, setRegistrations] = useState<RegistrationSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [trackFilter, setTrackFilter] = useState<string>("all");
  const [modeFilter, setModeFilter] = useState<string>("all");

  useEffect(() => {
    setLoading(true);
    fetch("/api/admin/registrations")
      .then((res) => (res.ok ? res.json() : { registrations: [] }))
      .then((data: { registrations?: RegistrationSummary[] }) => {
        setRegistrations(data.registrations ?? []);
      })
      .catch(() => onStatus("Unable to load event registrations.", true))
      .finally(() => setLoading(false));
  }, [onStatus]);

  const filtered = registrations.filter((reg) => {
    if (trackFilter !== "all" && reg.trackId !== trackFilter) return false;
    if (modeFilter !== "all" && reg.participationType !== modeFilter) return false;
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      reg.fullName.toLowerCase().includes(q) ||
      reg.registrationId.toLowerCase().includes(q) ||
      reg.email.toLowerCase().includes(q) ||
      reg.department.toLowerCase().includes(q) ||
      reg.studentId.toLowerCase().includes(q) ||
      reg.trackTitle.toLowerCase().includes(q) ||
      (reg.teamName || "").toLowerCase().includes(q)
    );
  });

  const downloadCsv = () => {
    const headers = [
      "Registration ID",
      "Full Name",
      "Track",
      "Participation Mode",
      "Participants",
      "Team Name",
      "Teammates",
      "Department",
      "Year of Study",
      "Roll Number",
      "Email",
      "Mobile Number",
      "Registered At",
    ];
    const rows = filtered.map((r) => [
      escapeCsv(r.registrationId),
      escapeCsv(r.fullName),
      escapeCsv(r.trackTitle),
      escapeCsv(r.participationType),
      escapeCsv(r.participationType === "team" ? r.teamSize : 1),
      escapeCsv(r.teamName || ""),
      escapeCsv(r.teamMembers || ""),
      escapeCsv(r.department),
      escapeCsv(r.yearOfStudy),
      escapeCsv(r.studentId),
      escapeCsv(r.email),
      escapeCsv(r.mobileNumber),
      escapeCsv(new Date(r.submittedAt).toLocaleString()),
    ]);
    const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sparkverse-registrations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onStatus(`Exported ${filtered.length} registrations as CSV.`);
  };

  const downloadExcel = () => {
    const tableRows = filtered
      .map(
        (r) => `
      <tr>
        <td>${escapeHtml(r.registrationId)}</td>
        <td>${escapeHtml(r.fullName)}</td>
        <td>${escapeHtml(r.trackTitle)}</td>
        <td>${escapeHtml(r.participationType)}</td>
        <td>${escapeHtml(r.participationType === "team" ? r.teamSize : 1)}</td>
        <td>${escapeHtml(r.teamName || "")}</td>
        <td>${escapeHtml(r.teamMembers || "")}</td>
        <td>${escapeHtml(r.department)}</td>
        <td>${escapeHtml(r.yearOfStudy)}</td>
        <td>${escapeHtml(r.studentId)}</td>
        <td>${escapeHtml(r.email)}</td>
        <td>${escapeHtml(r.mobileNumber)}</td>
        <td>${escapeHtml(new Date(r.submittedAt).toLocaleString())}</td>
      </tr>`,
      )
      .join("");

    const html = `<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body>
  <table border="1">
    <thead>
      <tr style="background:#009DFF;color:#FFFFFF;font-weight:bold;">
        <th>Registration ID</th>
        <th>Full Name</th>
        <th>Track</th>
        <th>Participation Mode</th>
        <th>Participants</th>
        <th>Team Name</th>
        <th>Teammates</th>
        <th>Department</th>
        <th>Year of Study</th>
        <th>Roll Number</th>
        <th>Email</th>
        <th>Mobile Number</th>
        <th>Registered At</th>
      </tr>
    </thead>
    <tbody>${tableRows}</tbody>
  </table>
</body>
</html>`;

    const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `sparkverse-registrations-${new Date().toISOString().slice(0, 10)}.xls`;
    a.click();
    URL.revokeObjectURL(url);
    onStatus(`Exported ${filtered.length} registrations as Excel (.xls).`);
  };

  const downloadPdf = () => {
    const win = window.open("", "_blank", "width=1080,height=760");
    if (!win) {
      onStatus("Please allow pop-ups to export the PDF report.", true);
      return;
    }
    const rowsHtml = filtered
      .map(
        (r) => `
      <tr>
        <td>${escapeHtml(r.registrationId)}</td>
        <td>${escapeHtml(r.fullName)}</td>
        <td>${escapeHtml(r.trackTitle)}</td>
        <td>${escapeHtml(
          r.participationType === "team"
            ? `Team (${r.teamSize})${r.teamName ? ` - ${r.teamName}` : ""}`
            : "Individual (1)",
        )}</td>
        <td>${escapeHtml(r.department)} · ${escapeHtml(r.yearOfStudy)}</td>
        <td>${escapeHtml(r.studentId)}</td>
        <td>${escapeHtml(r.email)}<br/>${escapeHtml(r.mobileNumber)}</td>
      </tr>`,
      )
      .join("");

    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Sparkverse 2027 — Event Registrations</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0b1623; margin: 28px; }
    h1 { margin: 0 0 6px; font-size: 20px; }
    p { margin: 0 0 18px; color: #475569; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #0f172a; color: #ffffff; }
    tr:nth-child(even) td { background: #f8fafc; }
  </style>
</head>
<body>
  <h1>SPARKVERSE 2027 — Event Registrations Report</h1>
  <p>Total Registrations: ${filtered.length} · Generated ${escapeHtml(new Date().toLocaleString())}</p>
  <table>
    <thead>
      <tr>
        <th>Reg ID</th>
        <th>Participant</th>
        <th>Track</th>
        <th>Mode / Team</th>
        <th>Dept &amp; Year</th>
        <th>Roll No.</th>
        <th>Contact</th>
      </tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
    win.document.close();
  };

  return (
    <div className="admin-card">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          gap: "14px",
          flexWrap: "wrap",
          marginBottom: "18px",
        }}
      >
        <div>
          <h2>Event Registrations ({filtered.length})</h2>
          <p className="admin-card-sub" style={{ marginBottom: 0 }}>
            {assignedTrackId === "all"
              ? "All participants registered across Sparkverse tracks. Export the filtered list below."
              : `Participants registered for the ${assignedTrackId} track.`}
          </p>
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="admin-btn-primary"
            onClick={downloadCsv}
            disabled={filtered.length === 0}
          >
            <Download size={14} />
            <span>Download CSV</span>
          </button>
          <button
            type="button"
            className="admin-btn-ghost"
            onClick={downloadExcel}
            disabled={filtered.length === 0}
          >
            <FileSpreadsheet size={14} />
            <span>Download Excel</span>
          </button>
          <button
            type="button"
            className="admin-btn-ghost"
            onClick={downloadPdf}
            disabled={filtered.length === 0}
          >
            <Printer size={14} />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(220px, 1.4fr) minmax(160px, 0.8fr) minmax(140px, 0.7fr)",
          gap: "10px",
          marginBottom: "18px",
        }}
      >
        <div style={{ position: "relative" }}>
          <Search
            size={15}
            style={{
              position: "absolute",
              left: "11px",
              top: "50%",
              transform: "translateY(-50%)",
              color: "var(--muted)",
            }}
          />
          <input
            type="text"
            placeholder="Search name, Reg ID, email, roll no, team..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%",
              padding: "10px 12px 10px 34px",
              borderRadius: "10px",
              border: "none",
              background: "var(--bg)",
              color: "var(--ink)",
              fontSize: "0.88rem",
            }}
          />
        </div>

        {assignedTrackId === "all" && (
          <select
            value={trackFilter}
            onChange={(e) => setTrackFilter(e.target.value)}
            style={{
              padding: "10px 12px",
              borderRadius: "10px",
              border: "none",
              background: "var(--bg)",
              color: "var(--ink)",
              fontSize: "0.88rem",
            }}
          >
            <option value="all">All Tracks</option>
            {tracks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        )}

        <select
          value={modeFilter}
          onChange={(e) => setModeFilter(e.target.value)}
          style={{
            padding: "10px 12px",
            borderRadius: "10px",
            border: "none",
            background: "var(--bg)",
            color: "var(--ink)",
            fontSize: "0.88rem",
          }}
        >
          <option value="all">All Modes</option>
          <option value="individual">Individual</option>
          <option value="team">Team</option>
        </select>
      </div>

      {loading ? (
        <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>Loading registrations...</p>
      ) : filtered.length === 0 ? (
        <div style={{ padding: "24px", textAlign: "center", color: "var(--muted)", fontSize: "0.9rem" }}>
          <FileText size={26} style={{ marginBottom: "8px", opacity: 0.7 }} />
          <p style={{ margin: 0 }}>No event registrations found matching the current filter.</p>
        </div>
      ) : (
        <div className="admin-coord-list">
          {filtered.map((reg) => (
            <div key={reg.registrationId} className="admin-coord-item" style={{ flexWrap: "wrap" }}>
              <div className="admin-coord-info">
                <strong>
                  {reg.fullName}{" "}
                  <span style={{ color: "var(--blue)", fontSize: "0.82rem", fontWeight: 600 }}>
                    {reg.registrationId}
                  </span>
                </strong>
                <span>
                  {reg.trackTitle} ·{" "}
                  {reg.participationType === "team"
                    ? `Team (${reg.teamSize} participants${reg.teamName ? ` · ${reg.teamName}` : ""})`
                    : "Individual (1 participant)"}
                </span>
                <span>
                  {reg.department} ({reg.yearOfStudy}) · Roll: {reg.studentId} · {reg.email} · {reg.mobileNumber}
                </span>
                {reg.teamMembers && (
                  <span>Teammates: {reg.teamMembers}</span>
                )}
              </div>
              <span style={{ fontSize: "0.78rem", color: "var(--muted)" }}>
                {new Date(reg.submittedAt).toLocaleDateString()}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
