"use client";

import jsQR from "jsqr";
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import {
  Camera,
  CameraOff,
  CheckCircle2,
  QrCode,
  Search,
  Upload,
  UserCheck,
  UserRound,
  XCircle,
} from "lucide-react";
import type { ParticipantLookupResult, RosterEntry } from "@/lib/db";

interface AttendanceScannerPanelProps {
  assignedTrackId?: string;
  onStatus: (msg: string, isError?: boolean) => void;
}

export default function AttendanceScannerPanel({
  assignedTrackId = "all",
  onStatus,
}: AttendanceScannerPanelProps) {
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [lookup, setLookup] = useState<ParticipantLookupResult | null>(null);
  const [loadingLookup, setLoadingLookup] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [autoCheckIn, setAutoCheckIn] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const lastScannedRef = useRef<string>("");

  const fetchRoster = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/attendance");
      if (!res.ok) return;
      const data = (await res.json()) as { roster?: RosterEntry[] };
      if (data.roster) setRoster(data.roster);
    } catch {
      // ignore network error
    }
  }, []);

  useEffect(() => {
    fetchRoster();
  }, [fetchRoster]);

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const markPresent = useCallback(
    async (
      payload: {
        participantKey: string;
        memberId: string;
        registrationId: string;
        fullName: string;
        trackId: string;
      },
      silent = false,
    ) => {
      try {
        const res = await fetch("/api/admin/attendance", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json()) as {
          attendance?: ParticipantLookupResult["attendance"];
          roster?: RosterEntry[];
          error?: string;
        };
        if (!res.ok) {
          onStatus(data.error || "Unable to mark attendance.", true);
          return;
        }
        if (data.roster) setRoster(data.roster);
        setLookup((prev) => (prev ? { ...prev, attendance: data.attendance ?? null } : prev));
        if (!silent) onStatus(`Marked ${payload.fullName} as Present.`);
      } catch {
        onStatus("Network error while marking attendance.", true);
      }
    },
    [onStatus],
  );

  const undoCheckIn = async (participantKey: string, fullName: string) => {
    try {
      const res = await fetch(
        `/api/admin/attendance?participantKey=${encodeURIComponent(participantKey)}`,
        { method: "DELETE" },
      );
      const data = (await res.json()) as { roster?: RosterEntry[] };
      if (res.ok) {
        if (data.roster) setRoster(data.roster);
        setLookup((prev) =>
          prev && prev.participantKey === participantKey ? { ...prev, attendance: null } : prev,
        );
        onStatus(`Cleared attendance for ${fullName}.`);
      }
    } catch {
      onStatus("Unable to update attendance.", true);
    }
  };

  const performLookup = useCallback(
    async (rawCode: string) => {
      const clean = rawCode.trim();
      if (!clean) return;
      setLoadingLookup(true);
      try {
        const res = await fetch(`/api/admin/attendance?code=${encodeURIComponent(clean)}`);
        const data = (await res.json()) as { result?: ParticipantLookupResult; error?: string };
        if (!res.ok || !data.result) {
          onStatus(data.error || "Lookup failed.", true);
          return;
        }
        setLookup(data.result);
        if (!data.result.found) {
          onStatus(`No participant found matching "${clean}".`, true);
        } else if (autoCheckIn && !data.result.attendance) {
          const fullName =
            data.result.user?.fullName || data.result.registrations[0]?.fullName || "Participant";
          const trackId = data.result.registrations[0]?.trackId || "general";
          await markPresent({
            participantKey: data.result.participantKey,
            memberId: data.result.memberId,
            registrationId: data.result.registrationId,
            fullName,
            trackId,
          });
        }
      } catch {
        onStatus("Network error during QR lookup.", true);
      } finally {
        setLoadingLookup(false);
      }
    },
    [autoCheckIn, markPresent, onStatus],
  );

  const startCamera = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      onStatus("Camera access is not supported in this browser. Use QR Image Upload or ID Lookup.", true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setCameraActive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      });

      const scanFrame = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = jsQR(imgData.data, imgData.width, imgData.height);
            if (decoded?.data && decoded.data !== lastScannedRef.current) {
              lastScannedRef.current = decoded.data;
              setCodeInput(decoded.data);
              performLookup(decoded.data);
            }
          }
        }
        if (streamRef.current) {
          rafRef.current = requestAnimationFrame(scanFrame);
        }
      };
      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      onStatus("Camera permission denied or unavailable. Use QR Image Upload or ID Lookup.", true);
      stopCamera();
    }
  };

  const handleQrImageUpload = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const decoded = jsQR(imageData.data, imageData.width, imageData.height);
        if (!decoded?.data) {
          onStatus("Could not detect a valid QR code in that image.", true);
        } else {
          setCodeInput(decoded.data);
          performLookup(decoded.data);
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    event.target.value = "";
  };

  const handleManualSubmit = (e: FormEvent) => {
    e.preventDefault();
    performLookup(codeInput);
  };

  const filteredRoster = roster.filter((entry) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      entry.fullName.toLowerCase().includes(q) ||
      entry.memberId.toLowerCase().includes(q) ||
      entry.registrationId.toLowerCase().includes(q) ||
      entry.email.toLowerCase().includes(q) ||
      entry.trackTitle.toLowerCase().includes(q)
    );
  });

  const checkedInCount = roster.filter((r) => Boolean(r.checkedInAt)).length;
  const profilePerson = lookup?.found
    ? {
        fullName: lookup.user?.fullName || lookup.registrations[0]?.fullName || "Participant",
        email: lookup.user?.email || lookup.registrations[0]?.email || "—",
        collegeName: lookup.user?.collegeName || lookup.registrations[0]?.collegeName || "—",
        department: lookup.user?.department || lookup.registrations[0]?.department || "—",
        yearOfStudy: lookup.user?.yearOfStudy || lookup.registrations[0]?.yearOfStudy || "—",
        studentId: lookup.user?.studentId || lookup.registrations[0]?.studentId || "—",
        mobileNumber: lookup.user?.mobileNumber || lookup.registrations[0]?.mobileNumber || "—",
      }
    : null;

  return (
    <>
      <div className="admin-grid-2">
        <div className="admin-card">
          <h2>QR Scanner &amp; Participant Lookup</h2>
          <p className="admin-card-sub">
            Scan any student&apos;s unique ID card QR using your camera, upload a QR screenshot, or enter their Sparkverse ID (e.g. <code>SV27001</code>).
          </p>

          <div style={{ display: "flex", gap: "10px", flexWrap: "wrap", marginBottom: "14px" }}>
            {cameraActive ? (
              <button type="button" className="admin-btn-danger" onClick={stopCamera}>
                <CameraOff size={15} />
                <span>Stop Camera</span>
              </button>
            ) : (
              <button type="button" className="admin-btn-primary" onClick={startCamera}>
                <Camera size={15} />
                <span>Start Camera Scanner</span>
              </button>
            )}

            <label className="admin-btn-ghost">
              <Upload size={15} />
              <span>Scan QR Image</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleQrImageUpload}
                style={{ display: "none" }}
              />
            </label>

            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "7px",
                fontSize: "0.84rem",
                color: "var(--muted)",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={autoCheckIn}
                onChange={(e) => setAutoCheckIn(e.target.checked)}
              />
              <span>Auto-mark Present on scan</span>
            </label>
          </div>

          {cameraActive && (
            <div
              style={{
                position: "relative",
                borderRadius: "12px",
                overflow: "hidden",
                border: "1px solid var(--blue)",
                marginBottom: "14px",
                background: "#030303",
              }}
            >
              <video
                ref={videoRef}
                muted
                playsInline
                style={{ width: "100%", maxHeight: "260px", objectFit: "cover", display: "block" }}
              />
              <canvas ref={canvasRef} style={{ display: "none" }} />
            </div>
          )}

          <form onSubmit={handleManualSubmit} style={{ display: "flex", gap: "8px" }}>
            <input
              type="text"
              placeholder="Enter SV27001, Registration ID, or scanned QR payload..."
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value)}
              style={{
                flex: 1,
                borderRadius: "10px",
                border: "1px solid var(--line)",
                background: "var(--bg)",
                color: "var(--ink)",
                padding: "10px 12px",
                fontSize: "0.9rem",
              }}
            />
            <button type="submit" className="admin-btn-primary" disabled={loadingLookup}>
              <QrCode size={15} />
              <span>{loadingLookup ? "Checking..." : "Lookup"}</span>
            </button>
          </form>
        </div>

        <div className="admin-card">
          <h2>Scanned Participant Profile</h2>
          <p className="admin-card-sub">
            Full participant details, registered tracks, and attendance check-in status.
          </p>

          {!lookup || !lookup.found || !profilePerson ? (
            <div
              style={{
                padding: "24px",
                borderRadius: "12px",
                border: "1px dashed var(--line)",
                textAlign: "center",
                color: "var(--muted)",
                fontSize: "0.9rem",
              }}
            >
              <UserRound size={28} style={{ marginBottom: "8px", opacity: 0.7 }} />
              <p style={{ margin: 0 }}>
                Scan a participant&apos;s QR code or select someone from the roster below to view their complete profile.
              </p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "12px",
                  flexWrap: "wrap",
                  paddingBottom: "12px",
                  borderBottom: "1px solid var(--line)",
                }}
              >
                <div>
                  <h3 style={{ margin: "0 0 4px", fontSize: "1.2rem" }}>{profilePerson.fullName}</h3>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", fontSize: "0.8rem" }}>
                    {lookup.memberId && (
                      <span className="admin-badge">ID: {lookup.memberId}</span>
                    )}
                    {lookup.registrationId && (
                      <span className="admin-badge">Reg: {lookup.registrationId}</span>
                    )}
                  </div>
                </div>

                {lookup.attendance ? (
                  <button
                    type="button"
                    className="admin-btn-danger"
                    onClick={() => undoCheckIn(lookup.participantKey, profilePerson.fullName)}
                  >
                    <XCircle size={15} />
                    <span>Checked In (Undo)</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="admin-btn-primary"
                    onClick={() =>
                      markPresent({
                        participantKey: lookup.participantKey,
                        memberId: lookup.memberId,
                        registrationId: lookup.registrationId,
                        fullName: profilePerson.fullName,
                        trackId: lookup.registrations[0]?.trackId || "general",
                      })
                    }
                  >
                    <UserCheck size={15} />
                    <span>Mark Present</span>
                  </button>
                )}
              </div>

              <div className="admin-form-grid" style={{ fontSize: "0.88rem" }}>
                <div>
                  <strong style={{ color: "var(--muted)", fontSize: "0.74rem", textTransform: "uppercase" }}>Email</strong>
                  <div>{profilePerson.email}</div>
                </div>
                <div>
                  <strong style={{ color: "var(--muted)", fontSize: "0.74rem", textTransform: "uppercase" }}>Mobile</strong>
                  <div>{profilePerson.mobileNumber}</div>
                </div>
                <div>
                  <strong style={{ color: "var(--muted)", fontSize: "0.74rem", textTransform: "uppercase" }}>College</strong>
                  <div>{profilePerson.collegeName}</div>
                </div>
                <div>
                  <strong style={{ color: "var(--muted)", fontSize: "0.74rem", textTransform: "uppercase" }}>Department &amp; Year</strong>
                  <div>{profilePerson.department} · {profilePerson.yearOfStudy}</div>
                </div>
                <div>
                  <strong style={{ color: "var(--muted)", fontSize: "0.74rem", textTransform: "uppercase" }}>Roll No. / Student ID</strong>
                  <div>{profilePerson.studentId}</div>
                </div>
                <div>
                  <strong style={{ color: "var(--muted)", fontSize: "0.74rem", textTransform: "uppercase" }}>Attendance Status</strong>
                  <div style={{ color: lookup.attendance ? "var(--mint)" : "var(--muted)", fontWeight: 600 }}>
                    {lookup.attendance
                      ? `Present (${new Date(lookup.attendance.checkedInAt).toLocaleString()})`
                      : "Not Checked In"}
                  </div>
                </div>
              </div>

              {lookup.registrations.length > 0 && (
                <div style={{ marginTop: "4px" }}>
                  <strong style={{ fontSize: "0.78rem", textTransform: "uppercase", color: "var(--muted)" }}>
                    Registered Tracks ({lookup.registrations.length})
                  </strong>
                  <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginTop: "8px" }}>
                    {lookup.registrations.map((reg) => (
                      <div
                        key={reg.registrationId}
                        style={{
                          padding: "10px 12px",
                          borderRadius: "10px",
                          border: "1px solid var(--line)",
                          background: "var(--bg)",
                          fontSize: "0.84rem",
                        }}
                      >
                        <strong>{reg.trackTitle}</strong> ·{" "}
                        {reg.participationType === "team"
                          ? `Team Participation (${reg.teamSize} teammates${reg.teamName ? ` · ${reg.teamName}` : ""})`
                          : "Individual Participation"}
                        <div style={{ color: "var(--muted)", marginTop: "4px" }}>
                          Task ID: {reg.registrationId} · Skills: {reg.relevantSkills}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="admin-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
            marginBottom: "16px",
          }}
        >
          <div>
            <h2>
              {assignedTrackId === "all"
                ? `All Track Participants & Attendance (${checkedInCount}/${roster.length} Present)`
                : `${assignedTrackId.toUpperCase()} Track Participants (${checkedInCount}/${roster.length} Present)`}
            </h2>
            <p className="admin-card-sub" style={{ marginBottom: 0 }}>
              {assignedTrackId === "all"
                ? "Chief Admin view: all registered students and track participations across Sparkverse."
                : `Track Coordinator view: showing participants registered for the ${assignedTrackId} track.`}
            </p>
          </div>
          <div style={{ position: "relative", minWidth: "250px" }}>
            <Search
              size={15}
              style={{ position: "absolute", left: "11px", top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }}
            />
            <input
              type="text"
              placeholder="Search name, SV27..., or track..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{
                width: "100%",
                padding: "9px 12px 9px 34px",
                borderRadius: "10px",
                border: "1px solid var(--line)",
                background: "var(--bg)",
                color: "var(--ink)",
                fontSize: "0.88rem",
              }}
            />
          </div>
        </div>

        {filteredRoster.length === 0 ? (
          <p style={{ color: "var(--muted)", fontSize: "0.9rem" }}>
            No participants match your search yet.
          </p>
        ) : (
          <div className="admin-coord-list">
            {filteredRoster.map((entry) => (
              <div key={entry.participantKey} className="admin-coord-item" style={{ flexWrap: "wrap" }}>
                <div className="admin-coord-info">
                  <strong>
                    {entry.fullName}{" "}
                    <span style={{ color: "var(--blue)", fontSize: "0.82rem", fontWeight: 600 }}>
                      {entry.memberId || entry.registrationId}
                    </span>
                  </strong>
                  <span>
                    {entry.trackTitle} · {entry.department || "—"} ({entry.yearOfStudy || "—"})
                  </span>
                  <span>
                    {entry.email} {entry.mobileNumber ? `· ${entry.mobileNumber}` : ""}
                  </span>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <button
                    type="button"
                    className="admin-btn-ghost"
                    style={{ padding: "7px 11px", fontSize: "0.8rem" }}
                    onClick={() => {
                      setCodeInput(entry.participantKey);
                      performLookup(entry.participantKey);
                    }}
                  >
                    View Full Profile
                  </button>
                  {entry.checkedInAt ? (
                    <button
                      type="button"
                      className="admin-btn-ghost"
                      style={{
                        padding: "7px 11px",
                        fontSize: "0.8rem",
                        borderColor: "var(--mint)",
                        color: "var(--mint)",
                      }}
                      onClick={() => undoCheckIn(entry.participantKey, entry.fullName)}
                    >
                      <CheckCircle2 size={14} />
                      <span>Present</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="admin-btn-primary"
                      style={{ padding: "7px 11px", fontSize: "0.8rem" }}
                      onClick={() =>
                        markPresent({
                          participantKey: entry.participantKey,
                          memberId: entry.memberId,
                          registrationId: entry.registrationId,
                          fullName: entry.fullName,
                          trackId: "general",
                        })
                      }
                    >
                      <UserCheck size={14} />
                      <span>Mark Present</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
