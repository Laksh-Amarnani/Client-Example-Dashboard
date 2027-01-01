import type { View } from "../app/session";
import { percent } from "../data/insights";
import type { Group } from "../data/types";
import type { Formats } from "./format";

export const esc = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

// Simple shapes drawn for this app.
const ICONS = [
  "M4 20V11h4v9zm6 0V4h4v16zm6 0v-6h4v6z",
  "M6 3h12v18l-3-2-3 2-3-2-3 2zm3 5h6v2H9zm0 4h6v2H9z",
  "M12 3a9 9 0 1 0 9 9h-9z M14 2v8h8a8 8 0 0 0-8-8z",
  "M12 2l3 6.5 7 .8-5.2 4.8 1.4 7-6.2-3.6-6.2 3.6 1.4-7L2 9.3l7-.8z",
];

// Longest unbroken word, so the stylesheet can size a figure to fit its card.
const widest = (value: string) => Math.min(30, Math.max(6, ...value.split(/\s+/).map((w) => w.length)));

const card = (label: string, value: string, i: number, extra = "") =>
  `<dl class="card t${i % 4}"><dt><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[i % 4]}"/></svg>${esc(label)}</dt><dd class="w${widest(value)}">${esc(value)}</dd>${extra && `<dd class="spark">${extra}</dd>`}</dl>`;

function spark(view: View): string {
  const points = view.summary.series?.points ?? [];
  if (points.length < 2) return "";
  const high = points.reduce((a, p) => Math.max(a, p.total), 0) || 1;
  const line = points
    .map((p, i) => `${((i / (points.length - 1)) * 100).toFixed(1)},${(22 - (Math.max(0, p.total) / high) * 20).toFixed(1)}`)
    .join(" ");
  return `<svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><polyline points="${line}"/></svg>`;
}

export function cards(view: View, f: Formats): string {
  const { summary: s, general, mapping } = view;
  if (general)
    return [
      card("Rows", f.count(general.records), 0),
      card("Columns", f.count(general.columns), 1),
      ...general.totals.map((t, i) => card(`Total ${t.column}`, f.count(t.total), i + 2)),
    ].join("");
  const unit = s.orders === null ? "record" : "order";
  return [
    card("Total sales", f.money(s.totalSales!), 0, spark(view)),
    card(s.orders === null ? "Records" : "Orders", f.count(s.orders ?? s.priced), 1),
    s.average === null ? "" : card(`Average per ${unit}`, f.money(s.average), 2),
    s.top && (mapping.category !== null || mapping.product !== null) ? card(`Top ${s.top.kind === "product" ? "item" : s.top.kind}`, s.top.name, 3) : "",
  ].join("");
}

export const insightList = (view: View) =>
  view.general || view.insights.length === 0
    ? ""
    : `<section class="panel wide"><h2>What stands out</h2><ul>${view.insights.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></section>`;

const gradient = (id: string) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="${id}-a"/><stop offset="1" class="${id}-b"/></linearGradient>`;
const GRADIENTS = `<defs>${gradient("col")}${gradient("peak")}</defs>`;

/** Three or four round values that span the data. */
export function scale(low: number, high: number): number[] {
  const top = high || (low < 0 ? 0 : 1);
  for (let power = 10 ** Math.floor(Math.log10(top - low) - 1); ; power *= 10)
    for (const step of [1, 2, 2.5, 5].map((n) => n * power)) {
      const first = Math.floor(low / step);
      const count = Math.ceil(top / step) - first;
      if (count <= 3) return Array.from({ length: Math.max(count, 2) + 1 }, (_, i) => (first + i) * step);
    }
}

function trend(view: View, f: Formats): string {
  const series = view.summary.series;
  if (!series || series.points.length < 2) return "";
  const { points, unit } = series;
  const label = unit === "month" ? f.month : f.day;
  const values = points.map((p) => p.total);
  const low = values.reduce((a, b) => Math.min(a, b), 0);
  const high = values.reduce((a, b) => Math.max(a, b), 0);
  const ticks = scale(low, high);
  const [floor, ceiling] = [ticks[0], ticks[ticks.length - 1]];
  const y = (v: number) => 190 - ((v - floor) / (ceiling - floor)) * 180;
  const best = points.reduce((a, b) => (b.total > a.total ? b : a));
  const title = `Sales by ${unit}, ${label(points[0].start)} to ${label(points[points.length - 1].start)}`;
  const peak = `Highest: ${f.money(best.total)} (${unit === "week" ? "week of " : ""}${label(best.start)})`;
  const slot = 1000 / points.length;
  const columns = points
    .map((p, i) => {
      const [top, bottom] = [Math.min(y(p.total), y(0)), Math.max(y(p.total), y(0))];
      const tip = `${unit === "week" ? "Week of " : ""}${label(p.start)}: ${f.money(p.total)}`;
      // The clear full-height strip makes short months easy to tap.
      return `<g data-tip="${esc(tip)}"><rect class="hit" x="${(i * slot).toFixed(1)}" width="${slot.toFixed(1)}" height="200"/><rect class="bar${p === best ? " best" : ""}" x="${(i * slot + slot * 0.18).toFixed(1)}" y="${top.toFixed(1)}" width="${(slot * 0.64).toFixed(1)}" height="${(bottom - top).toFixed(1)}"/></g>`;
    })
    .join("");
  return `<section class="panel wide"><h2>Sales over time</h2><p class="note"><span class="key"></span>${esc(peak)}</p>
<div class="plot"><div class="scale" aria-hidden="true">${[...ticks].reverse().map((t) => `<span>${esc(f.short(t))}</span>`).join("")}</div><div class="plot-body">
<svg class="trend" viewBox="0 0 1000 200" preserveAspectRatio="none" role="img" tabindex="0" aria-label="${esc(`${title}. ${peak}. Arrow keys read each ${unit}.`)}">${GRADIENTS}${ticks.map((t) => `<line x1="0" x2="1000" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}"/>`).join("")}${columns}</svg>
<div class="axis"><span>${esc(label(points[0].start))}</span><span>${esc(label(points[points.length - 1].start))}</span></div></div></div></section>`;
}

// A ring for the share of each category; bars when returns make shares meaningless.
function ring(title: string, groups: Group[], f: Formats): string {
  const total = groups.reduce((sum, g) => sum + g.total, 0);
  if (groups.length < 2 || total <= 0 || groups.some((g) => g.total < 0)) return bars(title, groups, f.money);
  const shown = groups.length > 6 ? [...groups.slice(0, 5), { name: "Everything else", total: groups.slice(5).reduce((s, g) => s + g.total, 0) }] : groups;
  let before = 0;
  const arcs = shown
    .map((g, i) => {
      const share = (g.total / total) * 100;
      const arc = `<circle class="s${i}" cx="21" cy="21" r="15.915" stroke-dasharray="${share.toFixed(2)} ${(100 - share).toFixed(2)}" stroke-dashoffset="${(25 - before).toFixed(2)}"/>`;
      before += share;
      return arc;
    })
    .join("");
  const legend = shown
    .map((g, i) => `<li><svg class="dot" viewBox="0 0 8 8" aria-hidden="true"><circle class="s${i}" cx="4" cy="4" r="4"/></svg><span>${esc(g.name)}</span><strong>${esc(f.money(g.total))}</strong><small>${esc(percent(g.total, total))}</small></li>`)
    .join("");
  return `<section class="panel"><h2>${esc(title)}</h2><div class="ring"><svg viewBox="0 0 42 42" aria-hidden="true">${arcs}</svg><ul>${legend}</ul></div></section>`;
}

function bars(title: string, groups: Group[], show: (n: number) => string): string {
  if (groups.length === 0) return "";
  const max = groups.reduce((a, g) => Math.max(a, g.total), 0) || 1;
  const items = groups
    .map((g) => {
      const width = ((Math.max(0, g.total) / max) * 100).toFixed(1);
      return `<li><div><span>${esc(g.name)}</span><strong>${esc(show(g.total))}</strong></div>
<svg aria-hidden="true"><rect class="track" width="100%" height="8" rx="4"/><rect class="fill" width="${width}%" height="8" rx="4"/></svg></li>`;
    })
    .join("");
  return `<section class="panel"><h2>${esc(title)}</h2><ol class="bars">${items}</ol></section>`;
}

// Long breakdowns are unreadable on a phone: keep nine and add up the rest.
function top10(groups: Group[]): Group[] {
  if (groups.length <= 10) return groups;
  return [...groups.slice(0, 9), { name: "Everything else", total: groups.slice(9).reduce((s, g) => s + g.total, 0) }];
}

export function charts(view: View, f: Formats): string {
  if (view.general)
    return view.general.common
      .map((c) => bars(`Most common: ${c.column}`, c.values.map((v) => ({ name: v.name, total: v.count })), f.count))
      .join("");
  const s = view.summary;
  return [
    trend(view, f),
    bars("Top items", s.topItems, f.money),
    ring("Sales by category", s.byCategory, f),
    bars("Sales by region", top10(s.byRegion), f.money),
  ].join("");
}

export function table({ table: t }: View): string {
  const cls = (i: number) => (t.head[i].num ? ' class="num"' : "");
  const head = t.head.map((h, i) => `<th scope="col"${cls(i)}>${esc(h.label)}</th>`).join("");
  const rows = t.rows.map((r) => `<tr>${r.map((c, i) => `<td${cls(i)}>${esc(c)}</td>`).join("")}</tr>`).join("");
  return `<thead><tr>${head}</tr></thead><tbody>${rows}</tbody>`;
}

export const pageLabel = ({ table: t }: View, f: Formats) =>
  `${f.count(t.total)} rows, page ${f.count(t.page)} of ${f.count(t.pages)}`;

export const choices = (all: string, values: string[], selected = "") =>
  `<option value="">${esc(all)}</option>` +
  values.map((v) => `<option value="${esc(v)}"${v === selected ? " selected" : ""}>${esc(v)}</option>`).join("");
