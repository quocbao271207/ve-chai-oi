import L from "leaflet";
import { useEffect, type ReactNode } from "react";
import { MapContainer, Polygon, TileLayer, useMap } from "react-leaflet";
import { ART } from "../lib/art";
import type { LatLng } from "../lib/geo";
import type { MaterialId } from "../lib/materials";
import { REGION, TILE_ATTR, TILE_URL } from "../lib/region";

export function VcMap({
  center = REGION.center,
  zoom = REGION.defaultZoom,
  children,
  className,
  zoomControl = false,
  showPilot = true,
  interactive = true,
  wheel = false,
}: {
  center?: LatLng;
  zoom?: number;
  children?: ReactNode;
  className?: string;
  zoomControl?: boolean;
  showPilot?: boolean;
  interactive?: boolean;
  wheel?: boolean;
}) {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      minZoom={REGION.minZoom}
      maxZoom={REGION.maxZoom}
      maxBounds={REGION.maxBounds}
      maxBoundsViscosity={1}
      zoomControl={zoomControl}
      attributionControl
      dragging={interactive}
      scrollWheelZoom={interactive && wheel}
      doubleClickZoom={interactive}
      touchZoom={interactive}
      className={className}
      style={{ height: "100%", width: "100%", zIndex: 0 }}
    >
      <TileLayer url={TILE_URL} attribution={TILE_ATTR} />
      {showPilot && (
        <Polygon
          positions={REGION.pilotZone}
          pathOptions={{ color: "#0E6B47", weight: 2, dashArray: "6 8", fillColor: "#1FA06D", fillOpacity: 0.035 }}
          interactive={false}
        />
      )}
      {children}
    </MapContainer>
  );
}

/** Cập nhật lại kích thước khi container thay đổi (Leaflet trong khung động). */
export function InvalidateOnMount() {
  const map = useMap();
  useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 120);
    return () => clearTimeout(t);
  }, [map]);
  return null;
}

export function FitTo({ points, padding = 40, maxZoom = 16 }: { points: LatLng[]; padding?: number; maxZoom?: number }) {
  const map = useMap();
  const key = points.map((p) => p.join(",")).join("|");
  useEffect(() => {
    if (!points.length) return;
    const b = L.latLngBounds(points.map((p) => L.latLng(p[0], p[1])));
    map.invalidateSize();
    map.fitBounds(b, { padding: [padding, padding], maxZoom, animate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}

// ---------------- Icon builders ----------------
const svg = (id: MaterialId, s: number) => `<svg viewBox="0 0 64 64" width="${s}" height="${s}">${ART[id]}</svg>`;

export function valuePin(label: string, material: MaterialId, opts: { donate?: boolean; selected?: boolean; mine?: boolean; muted?: boolean; hazard?: "warn" | "severe" } = {}) {
  const bg = opts.selected ? "#17251E" : opts.mine ? "#F5B82E" : "#fff";
  const fg = opts.selected ? "#fff" : "#17251E";
  const ring = opts.donate ? "box-shadow:0 0 0 2.5px #F06A3F, 0 4px 10px -2px rgba(0,0,0,.3);" : "box-shadow:0 0 0 1px rgba(0,0,0,.06), 0 4px 10px -2px rgba(0,0,0,.3);";
  const html = `<div style="transform:translate(-50%,-100%);display:inline-flex;flex-direction:column;align-items:center;${opts.muted ? "opacity:.45;" : ""}">
    <div style="display:flex;align-items:center;gap:3px;background:${bg};color:${fg};border-radius:999px;padding:3px 8px 3px 4px;font:700 11.5px 'Be Vietnam Pro',sans-serif;white-space:nowrap;${ring}">
      ${svg(material, 18)}<span>${label}</span>${opts.donate ? '<span style="font-size:10px">💛</span>' : ""}${
        opts.hazard
          ? `<span title="hazard" style="display:grid;place-items:center;width:16px;height:16px;border-radius:999px;font-size:10px;background:${opts.hazard === "severe" ? "#F06A3F" : "#F5B82E"}">⚠️</span>`
          : ""
      }
    </div>
    <div style="width:8px;height:8px;background:${bg};transform:rotate(45deg);margin-top:-5px;${opts.donate ? "box-shadow:2px 2px 0 1px #F06A3F" : ""}"></div>
  </div>`;
  return L.divIcon({ html, className: "vc-pin", iconSize: [0, 0] });
}

export function buyerPin(partner: boolean, selected = false) {
  const bg = selected ? "#17251E" : partner ? "#0E6B47" : "#5B6B7A";
  const html = `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center">
    <div style="width:36px;height:36px;border-radius:12px;background:${bg};display:grid;place-items:center;box-shadow:0 0 0 3px #fff,0 6px 14px -4px rgba(0,0,0,.4)">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9l1.5-5h15L21 9"/><path d="M4 9v11h16V9"/><path d="M3 9h18"/><path d="M10 20v-6h4v6"/></svg>
    </div>
    <div style="width:3px;height:8px;background:${bg};border-radius:2px;margin-top:1px"></div>
  </div>`;
  return L.divIcon({ html, className: "vc-pin", iconSize: [0, 0] });
}

export function mePin(label = "Bạn") {
  const html = `<div style="transform:translate(-50%,-50%);position:relative;display:grid;place-items:center">
    <div style="position:absolute;width:44px;height:44px;border-radius:999px;background:rgba(30,99,181,.25);animation:pulse-ring 1.8s ease-out infinite"></div>
    <div style="width:18px;height:18px;border-radius:999px;background:#1E63B5;border:3px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35)"></div>
    <div style="position:absolute;top:16px;background:#1E63B5;color:#fff;font:700 10px 'Be Vietnam Pro';padding:1px 6px;border-radius:6px;white-space:nowrap">${label}</div>
  </div>`;
  return L.divIcon({ html, className: "vc-pin", iconSize: [0, 0] });
}

export function stopPin(n: number | string, state: "next" | "done" | "todo" | "end") {
  const bg = { next: "#F06A3F", done: "#1FA06D", todo: "#17251E", end: "#0E6B47" }[state];
  const html = `<div style="transform:translate(-50%,-50%);width:${state === "next" ? 34 : 28}px;height:${state === "next" ? 34 : 28}px;border-radius:999px;background:${bg};color:#fff;display:grid;place-items:center;font:800 12px 'Be Vietnam Pro';box-shadow:0 0 0 3px #fff,0 4px 10px -2px rgba(0,0,0,.4)">${state === "done" ? "✓" : n}</div>`;
  return L.divIcon({ html, className: "vc-pin", iconSize: [0, 0] });
}

export function zoneLabel(title: string, sub: string, heat: number) {
  const bg = heat > 0.66 ? "#F06A3F" : heat > 0.33 ? "#F5B82E" : "#1FA06D";
  const fg = heat > 0.33 && heat <= 0.66 ? "#17251E" : "#fff";
  const html = `<div style="transform:translate(-50%,-50%);text-align:center;white-space:nowrap">
    <div style="display:inline-block;background:${bg};color:${fg};border-radius:14px;padding:5px 10px;font:800 13px 'Be Vietnam Pro';box-shadow:0 0 0 2.5px #fff,0 6px 14px -4px rgba(0,0,0,.35)">🔥 ${title}</div>
    <div style="margin-top:3px;font:700 10.5px 'Be Vietnam Pro';color:#17251E;text-shadow:0 0 3px #fff,0 0 3px #fff">${sub}</div>
  </div>`;
  return L.divIcon({ html, className: "vc-zone-label", iconSize: [0, 0] });
}

export const heatColor = (heat: number) => (heat > 0.66 ? "#F06A3F" : heat > 0.33 ? "#F5B82E" : "#1FA06D");
