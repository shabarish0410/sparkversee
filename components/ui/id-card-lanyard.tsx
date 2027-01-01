"use client";

import React, { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";

export interface IDCardLanyardProps {
  /** Full name shown on the card and used for the back-face signature. */
  name?: string;
  /** Role / track line under the name. */
  role?: string;
  /** Wordmark shown top-left on the front face. */
  brand?: string;
  /** Small caption under the wordmark. */
  brandTagline?: string;
  /** Three short values stacked top-right. */
  pillars?: [string, string, string];
  location?: string;
  idNumber?: string;
  /** Unique payload encoded into the front & back QR codes for attendance scanning. */
  qrValue?: string;
  validThru?: string;
  /** URL/label shown next to the back-face QR code. */
  site?: string;
  /** Social links shown as small icon buttons on the back face. Omit any you don't want rendered. */
  githubUrl?: string;
  linkedinUrl?: string;
  instagramUrl?: string;
  /** Horizontal anchor for the lanyard clip: a percentage ("50%"), a px value ("120px"), or "calc(100% - 130px)". */
  anchorX?: string;
  /** Vertical anchor offset in px from the top of the viewport (or container when inline). */
  anchorY?: number;
  /** Render inside a dedicated side-by-side slot instead of a fixed viewport overlay. */
  inline?: boolean;
  /** Stacking order of the fixed overlay. Raise this if the card renders under other fixed UI. */
  zIndex?: number;
  /** Show the "drag to swing" hint until the visitor first interacts with the card. */
  showHint?: boolean;
  className?: string;
}

const CSS = `
.idcl-root{
  --idcl-ink-faint:#5b6270;
  --idcl-accent:#009DFF;
  --idcl-accent-dim:#0057B8;
  --idcl-card:#f5f7fa;
  --idcl-card-2:#e6edf5;
  --idcl-card-ink:#071421;
  --idcl-card-soft:#4d6178;
  --idcl-card-line:#cbd7e6;
  --idcl-font-display:'Archivo','Inter',system-ui,sans-serif;
  --idcl-font-mono:'JetBrains Mono','Consolas',monospace;
  --idcl-font-script:'Caveat',cursive;
  font-family:'Work Sans','Inter',system-ui,sans-serif;
}
.idcl-root *{ box-sizing:border-box; }

@media (max-width: 1020px){
  .idcl-root:not(.idcl-root-inline){ display:none; }
}

.idcl-root-inline{
  position:relative;
  width:252px;
  height:576px;
  flex-shrink:0;
  overflow:visible;
}

.idcl-root-inline .idcl-card{
  width:236px;
  height:460px;
}

/* full-viewport overlay: transparent, click-through except on the card itself */
.idcl-stage{
  position:fixed;
  inset:0;
  z-index:var(--idcl-z, 60);
  pointer-events:none;
  overflow:visible;
}

.idcl-stage.idcl-stage-inline{
  position:relative;
  inset:auto;
  width:100%;
  height:100%;
  pointer-events:none;
  overflow:visible;
}

.idcl-rope{ position:absolute; inset:0; width:100%; height:100%; pointer-events:none; }

.idcl-rail{
  position:absolute; top:0; width:64px; height:6px;
  transform:translateX(-50%);
  background:linear-gradient(180deg, #1b3655, #071421);
  border-radius:0 0 4px 4px;
  box-shadow:0 2px 8px rgba(0,157,255,.35);
  pointer-events:none;
}

.idcl-card{
  position:absolute;
  width:clamp(192px, 15.8vw, 224px);
  aspect-ratio: 236 / 460;
  perspective:1400px;
  cursor:grab; touch-action:none; user-select:none;
  transform-origin:top center;
  pointer-events:auto;
}
.idcl-card:active{ cursor:grabbing; }

.idcl-flipper{ position:relative; width:100%; height:100%; transform-style:preserve-3d; }

.idcl-face{
  position:absolute; inset:0; border-radius:18px;
  padding:16px 16px 14px;
  display:flex; flex-direction:column;
  backface-visibility:hidden;
  box-shadow:
    0 32px 60px -16px rgba(0,0,0,.72),
    0 12px 26px -8px rgba(0,87,184,.35),
    inset 0 1px 0 rgba(255,255,255,.78),
    inset 0 0 0 1px rgba(0,157,255,.14);
}
.idcl-face::before{
  content:""; position:absolute; inset:0; border-radius:inherit; pointer-events:none;
  background:
    linear-gradient(180deg, rgba(255,255,255,.55) 0%, transparent 24%),
    radial-gradient(rgba(7,20,33,.06) 1px, transparent 1.3px) 0 0/3px 3px;
  mix-blend-mode:multiply; opacity:.55;
}
.idcl-face::after{
  content:""; position:absolute; inset:0; border-radius:inherit; pointer-events:none;
  background:radial-gradient(circle at var(--mx,50%) var(--my,50%), rgba(255,255,255,.68), transparent 40%);
  mix-blend-mode:overlay; opacity:0; transition:opacity .3s ease;
}
.idcl-card.idcl-hovering .idcl-face::after{ opacity:1; }

.idcl-front{ background:linear-gradient(165deg, var(--idcl-card), var(--idcl-card-2)); align-items:stretch; text-align:left; }
.idcl-back{ background:linear-gradient(165deg, var(--idcl-card-2), var(--idcl-card)); transform:rotateY(180deg); }

.idcl-holo{
  position:absolute; top:14px; bottom:14px; right:5px; width:6px; border-radius:5px;
  background:repeating-linear-gradient(125deg, #e8f4ff 0%, #b3dcff 14%, #7ec8ff 24%, #dceeff 34%, #e8f4ff 44%);
  background-size:220% 220%;
  animation:idcl-foil 7s linear infinite;
  box-shadow:inset 0 0 0 1px rgba(0,87,184,.16), 0 0 8px rgba(0,157,255,.32);
}
@keyframes idcl-foil{ to{ background-position:220% 0%; } }

.idcl-hole{ width:32px; height:9px; background:var(--idcl-card-ink); border-radius:5px; margin:0 auto 10px; flex-shrink:0; opacity:.88; }

.idcl-header{ display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:12px; gap:6px; }
.idcl-brand{ display:flex; align-items:flex-start; gap:6px; min-width:0; }
.idcl-brand-mark{ font-size:12px; color:var(--idcl-accent); line-height:1; margin-top:1px; }
.idcl-brand-text{ display:flex; flex-direction:column; min-width:0; }
.idcl-brand-text b{ font-family:var(--idcl-font-display); font-weight:800; font-size:11.5px; letter-spacing:.02em; color:var(--idcl-card-ink); line-height:1.2; }
.idcl-brand-text small{ font-family:var(--idcl-font-mono); font-size:6.1px; letter-spacing:.07em; text-transform:uppercase; color:var(--idcl-card-soft); }
.idcl-pillars{ display:flex; flex-direction:column; align-items:flex-end; gap:1px; flex-shrink:0; }
.idcl-pillars span{ font-family:var(--idcl-font-mono); font-size:6.6px; letter-spacing:.1em; text-transform:uppercase; color:var(--idcl-card-soft); }
.idcl-pillars i{ width:16px; height:2px; background:var(--idcl-accent); margin-top:3px; }

.idcl-photo{
  position:relative; width:100%; height:102px; border-radius:10px;
  background:#071421; overflow:hidden; margin-bottom:10px; flex-shrink:0;
  box-shadow:inset 0 0 0 1px rgba(0,157,255,.22), inset 0 2px 6px rgba(0,0,0,.28);
}
.idcl-photo svg{ width:100%; height:100%; display:block; }
.idcl-verified{
  position:absolute; right:-5px; bottom:-5px; width:22px; height:22px; border-radius:50%;
  background:linear-gradient(160deg, var(--idcl-accent), var(--idcl-accent-dim));
  display:flex; align-items:center; justify-content:center;
  box-shadow:0 2px 8px rgba(0,87,184,.5), 0 0 0 3px var(--idcl-card);
}
.idcl-verified svg{ width:11px; height:11px; }

.idcl-name{
  margin:0 0 2px;
  font-family:var(--idcl-font-display);
  font-weight:800;
  font-size:17px;
  color:var(--idcl-card-ink);
  letter-spacing:-.015em;
  line-height:1.18;
  flex-shrink:0;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
.idcl-role{
  margin:0 0 10px;
  font-size:9.5px;
  color:var(--idcl-accent-dim);
  font-weight:700;
  letter-spacing:.08em;
  text-transform:uppercase;
  line-height:1.25;
  flex-shrink:0;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}

.idcl-divider{ width:100%; height:1px; background:var(--idcl-card-line); margin-bottom:10px; }

.idcl-idrow{ width:100%; display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:12px; }
.idcl-idrow-labels{ display:flex; flex-direction:column; gap:5px; font-family:var(--idcl-font-mono); min-width:0; }
.idcl-idrow-labels div{ display:flex; flex-direction:column; gap:1px; min-width:0; }
.idcl-idrow-labels span{ font-size:6.8px; letter-spacing:.07em; text-transform:uppercase; color:var(--idcl-card-soft); }
.idcl-idrow-labels b{ font-size:8.6px; font-weight:600; color:var(--idcl-card-ink); overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }

.idcl-footer{
  width:100%; margin-top:auto; padding-top:9px; border-top:1px solid var(--idcl-card-line);
  text-align:center; font-family:var(--idcl-font-mono); font-size:8px; letter-spacing:.14em; text-transform:uppercase;
  color:var(--idcl-card-soft);
}
.idcl-footer i{ color:var(--idcl-accent); font-style:normal; margin:0 5px; }

.idcl-stripe{ width:100%; height:28px; background:repeating-linear-gradient(45deg, #071421, #071421 6px, #0d2238 6px, #0d2238 12px); border-radius:3px; margin-bottom:12px; }
.idcl-barcode{ display:flex; align-items:flex-end; gap:2px; height:30px; width:100%; background:#fff; border-radius:3px; padding:0 4px; margin-bottom:8px; overflow:hidden; }
.idcl-barcode span{ width:2px; background:#071421; }
.idcl-idnum{ margin:0 0 8px; font-family:var(--idcl-font-mono); font-size:9px; font-weight:600; color:var(--idcl-card-ink); letter-spacing:.03em; display:flex; justify-content:space-between; gap:6px; font-variant-numeric: tabular-nums; }
.idcl-idnum em{ font-style:normal; color:var(--idcl-card-soft); }

.idcl-backrow{ display:flex; gap:10px; align-items:flex-start; margin-bottom:10px; }
.idcl-qr{ display:flex; align-items:center; justify-content:center; width:60px; height:60px; background:#fff; padding:3px; border-radius:4px; flex-shrink:0; box-shadow:0 0 0 1px var(--idcl-card-line); overflow:hidden; }
.idcl-qr img{ width:100%; height:100%; display:block; image-rendering:pixelated; }
.idcl-qr.idcl-small{ width:48px; height:48px; padding:2px; }

.idcl-scan{ font-family:var(--idcl-font-mono); font-size:8px; color:var(--idcl-card-soft); line-height:1.45; padding-top:2px; text-align:left; }
.idcl-scan b{ color:var(--idcl-card-ink); display:block; font-size:8.6px; margin-bottom:2px; letter-spacing:.02em; }

.idcl-connect{ display:flex; align-items:center; justify-content:space-between; margin-top:10px; }
.idcl-connect span{ font-family:var(--idcl-font-mono); font-size:7.6px; letter-spacing:.1em; text-transform:uppercase; color:var(--idcl-card-soft); }
.idcl-connect-icons{ display:flex; gap:6px; }
.idcl-connect-icons a{
  width:24px; height:24px; border-radius:50%;
  display:flex; align-items:center; justify-content:center;
  border:1px solid var(--idcl-card-line); color:var(--idcl-card-soft);
  transition:border-color .15s ease, color .15s ease, transform .15s ease;
}
.idcl-connect-icons a:hover{ border-color:var(--idcl-accent); color:var(--idcl-accent); transform:translateY(-1px); }
.idcl-connect-icons svg{ width:12px; height:12px; }

.idcl-sig{ margin-top:auto; }
.idcl-sig .idcl-script{
  font-family:var(--idcl-font-script);
  font-size:25px;
  color:var(--idcl-card-ink);
  line-height:1.05;
  overflow:hidden;
  text-overflow:ellipsis;
  white-space:nowrap;
}
.idcl-sig small{ display:block; font-family:var(--idcl-font-mono); font-size:7.5px; letter-spacing:.08em; text-transform:uppercase; color:var(--idcl-card-soft); border-top:1px solid var(--idcl-card-line); margin-top:4px; padding-top:4px; }

.idcl-hint{
  position:fixed; bottom:24px; right:24px;
  display:flex; align-items:center; gap:6px;
  background:rgba(7,20,33,.88);
  border:1px solid rgba(0,157,255,.32);
  color:#f5f7fa;
  padding:8px 14px;
  border-radius:999px;
  font-family:var(--idcl-font-mono);
  font-size:10.5px; letter-spacing:.03em;
  pointer-events:none;
  opacity:1;
  transition:opacity .4s ease;
  white-space:nowrap;
  box-shadow:0 12px 28px rgba(0,0,0,.45);
}
.idcl-hint.idcl-hint-hidden{ opacity:0; }
.idcl-hint svg{ width:13px; height:13px; color:#009DFF; flex-shrink:0; }
.idcl-stage-inline .idcl-hint{
  position:absolute;
  bottom:8px;
  left:50%;
  right:auto;
  transform:translateX(-50%);
  padding:6px 12px;
  font-size:9.5px;
}
`;

export function IDCardLanyard({
  name = "Event Participant",
  role = "Select a Track",
  brand = "SPARKVERSE",
  brandTagline = "Spark Innovation Centre",
  pillars = ["Innovate", "Build", "Launch"],
  location = "Spark Innovation Centre",
  idNumber = "PENDING",
  qrValue,
  validThru = "EVENT PASS",
  site = "sparkverse / pass",
  githubUrl,
  linkedinUrl,
  instagramUrl,
  anchorX = "calc(100% - 134px)",
  anchorY = 74,
  inline = false,
  zIndex = 60,
  showHint = true,
  className = "",
}: IDCardLanyardProps) {
  const uid = React.useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const gradId = `${uid}-faceGrad`;
  const dotsId = `${uid}-dots`;
  const sceneRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const flipperRef = useRef<HTMLDivElement>(null);
  const barcodeRef = useRef<HTMLDivElement>(null);
  const [interacted, setInteracted] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  const resolvedQrValue = (qrValue || `SPARKVERSE:PASS:${idNumber}:${name}:${role}`).trim();

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(resolvedQrValue, {
      width: 160,
      margin: 1,
      errorCorrectionLevel: "M",
      color: { dark: "#071421", light: "#ffffff" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [resolvedQrValue]);

  // Load display fonts once (non-blocking fallback to Inter/system-ui offline)
  useEffect(() => {
    const id = "idcl-fonts";
    if (document.getElementById(id)) return;
    const link = document.createElement("link");
    link.id = id;
    link.rel = "stylesheet";
    link.href =
      "https://fonts.googleapis.com/css2?family=Archivo:wght@600;700;800&family=Work+Sans:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600&family=Caveat:wght@600;700&display=swap";
    document.head.appendChild(link);
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    const canvas = canvasRef.current;
    const rail = railRef.current;
    const card = cardRef.current;
    const flipper = flipperRef.current;
    const barcodeEl = barcodeRef.current;
    if (!scene || !canvas || !rail || !card || !flipper || !barcodeEl) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    barcodeEl.innerHTML = "";
    let hash = 0;
    for (let i = 0; i < resolvedQrValue.length; i++) {
      hash = (hash * 31 + resolvedQrValue.charCodeAt(i)) >>> 0;
    }
    for (let i = 0; i < 30; i++) {
      const bar = document.createElement("span");
      const bit = ((hash >>> (i % 24)) + i * 37) % 100;
      bar.style.height = (bit > 40 ? 100 : 55) + "%";
      barcodeEl.appendChild(bar);
    }

    function resolveAnchorX() {
      const rect = scene!.getBoundingClientRect();
      const v = anchorX.trim();
      const calcMatch = v.match(/^calc\(\s*100%\s*-\s*([\d.]+)px\s*\)$/);
      if (calcMatch) return rect.width - parseFloat(calcMatch[1]);
      if (v.endsWith("%")) return rect.width * (parseFloat(v) / 100);
      return parseFloat(v);
    }

    const anchor = { x: resolveAnchorX(), y: anchorY };

    function resize() {
      const rect = scene!.getBoundingClientRect();
      canvas!.width = rect.width;
      canvas!.height = rect.height;
      anchor.x = resolveAnchorX();
      rail!.style.left = anchor.x + "px";
      rail!.style.top = anchor.y - 3 + "px";
    }
    resize();

    const NUM_POINTS = 13;
    const REST_LENGTH = inline ? 68 : 118;
    const SEGMENT_LENGTH = REST_LENGTH / (NUM_POINTS - 1);
    const GRAVITY = 0.55;
    const FRICTION = 0.98;
    const CONSTRAINT_ITERATIONS = 6;
    const TAP_THRESHOLD = 6;
    const MAX_TILT = 9;

    type Pt = { x: number; y: number; oldx: number; oldy: number; pinned: boolean };
    const points: Pt[] = [];
    for (let i = 0; i < NUM_POINTS; i++) {
      const y = anchor.y + i * SEGMENT_LENGTH;
      points.push({ x: anchor.x, y, oldx: anchor.x, oldy: y, pinned: i === 0 });
    }

    let dragging = false;
    let flipped = false;
    let downPos = { x: anchor.x, y: anchor.y };
    let pointer = { x: anchor.x, y: anchor.y + REST_LENGTH };
    let lastPointer = { ...pointer };
    let velocity = { x: 0, y: 0 };

    let flipTarget = 0;
    let flipCurrent = 0;
    const tiltTarget = { x: 0, y: 0 };
    const tiltCurrent = { x: 0, y: 0 };
    let mouse = { x: -9999, y: -9999 };

    function getScenePos(e: PointerEvent) {
      const rect = scene!.getBoundingClientRect();
      return { x: e.clientX - rect.left, y: e.clientY - rect.top };
    }

    function clampToScene(p: { x: number; y: number }) {
      const margin = 12;
      const minX = inline ? -40 : margin;
      const maxX = inline ? canvas!.width + 40 : canvas!.width - margin;
      p.x = Math.max(minX, Math.min(maxX, p.x));
      p.y = Math.max(anchor.y + 18, Math.min(canvas!.height - 18, p.y));
      return p;
    }

    function updatePoints() {
      for (let i = 1; i < points.length; i++) {
        if (dragging && i === points.length - 1) continue;
        const p = points[i];
        const vx = (p.x - p.oldx) * FRICTION;
        const vy = (p.y - p.oldy) * FRICTION;
        p.oldx = p.x;
        p.oldy = p.y;
        p.x += vx;
        p.y += vy + GRAVITY;
      }
    }

    function applyConstraints() {
      points[0].x = anchor.x;
      points[0].y = anchor.y;
      if (dragging) {
        const last = points[points.length - 1];
        last.x = pointer.x;
        last.y = pointer.y;
      }
      for (let iter = 0; iter < CONSTRAINT_ITERATIONS; iter++) {
        for (let i = 0; i < points.length - 1; i++) {
          const p1 = points[i];
          const p2 = points[i + 1];
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 0.0001;
          const diff = (SEGMENT_LENGTH - dist) / dist;
          const offX = dx * diff * 0.5;
          const offY = dy * diff * 0.5;
          const p1Locked = p1.pinned;
          const p2Locked = dragging && i + 1 === points.length - 1;
          if (!p1Locked) {
            p1.x -= offX;
            p1.y -= offY;
          }
          if (!p2Locked) {
            p2.x += offX;
            p2.y += offY;
          }
        }
      }
      for (let i = 1; i < points.length; i++) clampToScene(points[i]);
    }

    function drawRope() {
      ctx!.clearRect(0, 0, canvas!.width, canvas!.height);
      const path: { x: number; y: number; cx?: number; cy?: number }[] = [];
      path.push({ x: points[0].x, y: points[0].y });
      for (let i = 1; i < points.length - 1; i++) {
        const midX = (points[i].x + points[i + 1].x) / 2;
        const midY = (points[i].y + points[i + 1].y) / 2;
        path.push({ x: points[i].x, y: points[i].y, cx: midX, cy: midY });
      }
      path.push({ x: points[points.length - 1].x, y: points[points.length - 1].y });

      function strokeRibbon(style: string | CanvasGradient, width: number) {
        ctx!.beginPath();
        ctx!.moveTo(path[0].x, path[0].y);
        for (let i = 1; i < path.length; i++) {
          const p = path[i];
          if (p.cx !== undefined) ctx!.quadraticCurveTo(p.x, p.y, p.cx, p.cy as number);
          else ctx!.lineTo(p.x, p.y);
        }
        ctx!.strokeStyle = style;
        ctx!.lineWidth = width;
        ctx!.lineCap = "round";
        ctx!.lineJoin = "round";
        ctx!.stroke();
      }

      ctx!.save();
      ctx!.translate(2, 4);
      ctx!.globalAlpha = 0.35;
      strokeRibbon("#000000", 16);
      ctx!.restore();

      strokeRibbon("#071421", 16);
      strokeRibbon("rgba(0,157,255,0.28)", 16.5);
      strokeRibbon("#0b2440", 13.5);
      strokeRibbon("rgba(0,157,255,0.42)", 2.5);

      const markIdx = Math.floor(points.length * 0.34);
      const m = points[markIdx];
      const mPrev = points[markIdx - 1];
      const mNext = points[markIdx + 1];
      const angle = Math.atan2(mNext.y - mPrev.y, mNext.x - mPrev.x) + Math.PI / 2;
      ctx!.save();
      ctx!.translate(m.x, m.y);
      ctx!.rotate(angle);
      ctx!.strokeStyle = "rgba(255,255,255,0.72)";
      ctx!.lineWidth = 1.4;
      ctx!.lineCap = "round";
      ctx!.lineJoin = "round";
      ctx!.beginPath();
      ctx!.moveTo(-4, 3.5);
      ctx!.lineTo(0, -3.5);
      ctx!.lineTo(4, 3.5);
      ctx!.stroke();
      ctx!.restore();
    }

    function drawClip() {
      ctx!.save();
      ctx!.translate(anchor.x, anchor.y - 2);
      const g = ctx!.createLinearGradient(-11, -9, 11, 9);
      g.addColorStop(0, "#dbeafe");
      g.addColorStop(0.35, "#7ea6cc");
      g.addColorStop(0.65, "#365470");
      g.addColorStop(1, "#142232");
      ctx!.fillStyle = g;
      ctx!.beginPath();
      ctx!.roundRect(-11, -9, 22, 16, 4);
      ctx!.fill();
      ctx!.strokeStyle = "rgba(0,157,255,.35)";
      ctx!.lineWidth = 1;
      ctx!.stroke();
      ctx!.strokeStyle = "rgba(255,255,255,.65)";
      ctx!.lineWidth = 1;
      ctx!.beginPath();
      ctx!.moveTo(-8, -6);
      ctx!.lineTo(8, -6);
      ctx!.stroke();
      ctx!.fillStyle = "#071421";
      ctx!.beginPath();
      ctx!.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx!.fill();
      ctx!.restore();
    }

    function positionCard() {
      const last = points[points.length - 1];
      const prev = points[points.length - 2];
      const angle = Math.atan2(last.y - prev.y, last.x - prev.x) - Math.PI / 2;
      card!.style.left = last.x - card!.offsetWidth / 2 + "px";
      card!.style.top = last.y + "px";
      card!.style.transform = `rotate(${angle}rad)`;
    }

    function updateTiltAndSheen() {
      flipCurrent += (flipTarget - flipCurrent) * 0.16;

      const hovering = !dragging && mouse.x > -1000;
      if (hovering) {
        const cx = card!.offsetLeft + card!.offsetWidth / 2;
        const cy = card!.offsetTop + card!.offsetHeight / 2;
        const dx = Math.max(-1, Math.min(1, (mouse.x - cx) / (card!.offsetWidth / 2)));
        const dy = Math.max(-1, Math.min(1, (mouse.y - cy) / (card!.offsetHeight / 2)));
        tiltTarget.y = dx * MAX_TILT;
        tiltTarget.x = -dy * MAX_TILT;

        const mx = Math.max(0, Math.min(100, ((mouse.x - card!.offsetLeft) / card!.offsetWidth) * 100));
        const my = Math.max(0, Math.min(100, ((mouse.y - card!.offsetTop) / card!.offsetHeight) * 100));
        card!.style.setProperty("--mx", mx + "%");
        card!.style.setProperty("--my", my + "%");
        card!.classList.add("idcl-hovering");
      } else {
        tiltTarget.x = 0;
        tiltTarget.y = 0;
        card!.classList.remove("idcl-hovering");
      }

      tiltCurrent.x += (tiltTarget.x - tiltCurrent.x) * 0.12;
      tiltCurrent.y += (tiltTarget.y - tiltCurrent.y) * 0.12;

      flipper!.style.transform = `rotateY(${flipCurrent + tiltCurrent.y}deg) rotateX(${tiltCurrent.x}deg)`;
    }

    let raf = 0;
    function loop() {
      updatePoints();
      applyConstraints();
      drawRope();
      drawClip();
      positionCard();
      updateTiltAndSheen();
      raf = requestAnimationFrame(loop);
    }

    const onCardDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("a")) return;
      e.preventDefault();
      dragging = true;
      setInteracted(true);
      card!.setPointerCapture(e.pointerId);
      const pos = clampToScene(getScenePos(e));
      pointer = pos;
      lastPointer = pos;
      downPos = pos;
    };
    const onWindowMove = (e: PointerEvent) => {
      mouse = getScenePos(e);
      if (!dragging) return;
      const pos = clampToScene(mouse);
      velocity.x = pos.x - lastPointer.x;
      velocity.y = pos.y - lastPointer.y;
      lastPointer = pos;
      pointer = pos;
    };
    const onWindowUp = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      const pos = getScenePos(e);
      const dist = Math.hypot(pos.x - downPos.x, pos.y - downPos.y);
      if (dist < TAP_THRESHOLD) {
        flipped = !flipped;
        flipTarget = flipped ? 180 : 0;
        const last = points[points.length - 1];
        last.oldx = last.x;
        last.oldy = last.y;
        return;
      }
      const last = points[points.length - 1];
      last.oldx = last.x - velocity.x;
      last.oldy = last.y - velocity.y;
    };
    const onResize = () => resize();
    const onPointerOut = (e: PointerEvent) => {
      if (e.relatedTarget === null) mouse = { x: -9999, y: -9999 };
    };

    card.addEventListener("pointerdown", onCardDown);
    window.addEventListener("pointermove", onWindowMove);
    window.addEventListener("pointerup", onWindowUp);
    window.addEventListener("resize", onResize);
    document.addEventListener("pointerout", onPointerOut);

    // Gentle initial sway when arriving on the register page
    const lastPt = points[points.length - 1];
    lastPt.oldx -= 1.1;

    loop();

    return () => {
      cancelAnimationFrame(raf);
      card.removeEventListener("pointerdown", onCardDown);
      window.removeEventListener("pointermove", onWindowMove);
      window.removeEventListener("pointerup", onWindowUp);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("pointerout", onPointerOut);
    };
  }, [anchorX, anchorY, inline]);

  const isIssued = Boolean(idNumber && idNumber !== "PENDING");

  return (
    <div className={`idcl-root${inline ? " idcl-root-inline" : ""} ${className}`} style={{ "--idcl-z": zIndex } as React.CSSProperties}>
      <style>{CSS}</style>

      <div className={`idcl-stage${inline ? " idcl-stage-inline" : ""}`} ref={sceneRef}>
        <canvas className="idcl-rope" ref={canvasRef} />
        <div className="idcl-rail" ref={railRef} />

        <div className="idcl-card" ref={cardRef}>
          <div className="idcl-flipper" ref={flipperRef}>
            <div className="idcl-face idcl-front">
              <div className="idcl-hole" />
              <div className="idcl-holo" />

              <div className="idcl-header">
                <div className="idcl-brand">
                  <span className="idcl-brand-mark">▲</span>
                  <div className="idcl-brand-text">
                    <b>{brand}</b>
                    <small>{brandTagline}</small>
                  </div>
                </div>
                <div className="idcl-pillars">
                  {pillars.map((p) => (
                    <span key={p}>{p}</span>
                  ))}
                  <i />
                </div>
              </div>

              <div className="idcl-photo">
                <svg viewBox="0 0 182 100" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">
                  <defs>
                    <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0" stopColor="#4cc3ff" />
                      <stop offset="1" stopColor="#0057b8" />
                    </linearGradient>
                    <pattern id={dotsId} width="6" height="6" patternUnits="userSpaceOnUse">
                      <circle cx="3" cy="3" r="0.8" fill="#ffffff" opacity="0.28" />
                    </pattern>
                  </defs>
                  <rect width="182" height="100" fill="#071421" />
                  <circle cx="91" cy="62" r="46" fill={`url(#${gradId})`} />
                  <path d="M42,46 Q91,-18 140,46 L140,66 Q91,38 42,66 Z" fill="#0b1e33" />
                  <circle cx="72" cy="62" r="3.6" fill="#071421" />
                  <circle cx="110" cy="62" r="3.6" fill="#071421" />
                  <path d="M75,78 Q91,86 107,78" stroke="#071421" strokeWidth="2.8" fill="none" strokeLinecap="round" />
                  <rect width="182" height="100" fill={`url(#${dotsId})`} />
                </svg>
                <span className="idcl-verified">
                  <svg viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12l5 5L20 6" />
                  </svg>
                </span>
              </div>

              <h2 className="idcl-name">{name}</h2>
              <p className="idcl-role">{role}</p>
              <div className="idcl-divider" />

              <div className="idcl-idrow">
                <div className="idcl-idrow-labels">
                  <div>
                    <span>Pass ID</span>
                    <b>{idNumber}</b>
                  </div>
                  <div>
                    <span>Institution</span>
                    <b>{location}</b>
                  </div>
                  <div>
                    <span>Status</span>
                    <b>{isIssued ? "CONFIRMED" : validThru}</b>
                  </div>
                </div>
                <div className="idcl-qr idcl-small">
                  {qrDataUrl ? <img src={qrDataUrl} alt={`QR code for ${idNumber}`} /> : null}
                </div>
              </div>

              <div className="idcl-footer">
                {pillars[0]}<i>·</i>{pillars[1]}<i>·</i>{pillars[2]}
              </div>
            </div>

            <div className="idcl-face idcl-back">
              <div className="idcl-hole" />
              <div className="idcl-holo" />
              <div className="idcl-stripe" />

              <div className="idcl-idnum">
                <span>{isIssued ? idNumber : "PASS PENDING"}</span>
                <em>{isIssued ? "VERIFIED" : validThru}</em>
              </div>
              <div className="idcl-barcode" ref={barcodeRef} />

              <div className="idcl-backrow">
                <div className="idcl-qr">
                  {qrDataUrl ? <img src={qrDataUrl} alt={`QR code for ${idNumber}`} /> : null}
                </div>
                <div className="idcl-scan">
                  <b>Event pass preview</b>
                  {site}
                  <br />
                  Present your issued ID
                  <br />
                  at event check-in.
                </div>
              </div>

              {(githubUrl || linkedinUrl || instagramUrl) && (
                <div className="idcl-connect">
                  <span>Connect</span>
                  <div className="idcl-connect-icons">
                    {githubUrl && (
                      <a href={githubUrl} target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                          <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22" />
                        </svg>
                      </a>
                    )}
                    {linkedinUrl && (
                      <a href={linkedinUrl} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                          <rect x="2" y="9" width="4" height="12" />
                          <circle cx="4" cy="4" r="2" />
                        </svg>
                      </a>
                    )}
                    {instagramUrl && (
                      <a href={instagramUrl} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
                          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                        </svg>
                      </a>
                    )}
                  </div>
                </div>
              )}

              <div className="idcl-sig">
                <div className="idcl-script">{name}</div>
                <small>Participant Signature</small>
              </div>
            </div>
          </div>
        </div>

        {showHint && (
          <div className={`idcl-hint ${interacted ? "idcl-hint-hidden" : ""}`}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
              <path d="M12 3v18M7 8l-4 4 4 4M17 8l4 4-4 4" />
            </svg>
            Drag to swing · Click to flip
          </div>
        )}
      </div>
    </div>
  );
}

export default IDCardLanyard;
