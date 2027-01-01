import type { View } from "../app/session";
import type { Group } from "../data/types";
import type { Formats } from "./format";

export const esc = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const card = (label: string, value: string) => `<dl class="panel card"><dt>${esc(label)}</dt><dd>${esc(value)}</dd></dl>`;

export function cards(view: View, f: Formats): string {
  const { summary: s, general, mapping } = view;
  if (general)
    return [
      card("Rows", f.count(general.records)),
      card("Columns", f.count(general.columns)),
      ...general.totals.map((t) => card(`Total ${t.column}`, f.count(t.total))),
    ].join("");
  const unit = s.orders === null ? "record" : "order";
  return [
    card("Total sales", f.money(s.totalSales!)),
    card(s.orders === null ? "Records" : "Orders", f.count(s.orders ?? s.records)),
    s.average === null ? "" : card(`Average per ${unit}`, f.money(s.average)),
    s.top && (mapping.category !== null || mapping.product !== null) ? card(`Top ${s.top.kind === "product" ? "item" : s.top.kind}`, s.top.name) : "",
  ].join("");
}

export const insightList = (view: View) =>
  view.general || view.insights.length === 0
    ? ""
    : `<section class="panel wide"><h2>What stands out</h2><ul>${view.insights.map((i) => `<li>${esc(i)}</li>`).join("")}</ul></section>`;

function trend(view: View, f: Formats): string {
  const series = view.summary.series;
  if (!series || series.points.length < 2) return "";
  const { points, unit } = series;
  const label = unit === "month" ? f.month : f.day;
  const values = points.map((p) => p.total);
  const low = values.reduce((a, b) => Math.min(a, b), 0);
  const high = values.reduce((a, b) => Math.max(a, b), 0);
  const y = (v: number) => (196 - ((v - low) / (high - low || 1)) * 192).toFixed(1);
  const line = points.map((p, i) => `${((i / (points.length - 1)) * 1000).toFixed(1)},${y(p.total)}`).join(" ");
  const best = points.reduce((a, b) => (b.total > a.total ? b : a));
  const title = `Sales by ${unit}, ${label(points[0].start)} to ${label(points[points.length - 1].start)}`;
  const peak = `Highest: ${f.money(best.total)} (${unit === "week" ? "week of " : ""}${label(best.start)})`;
  return `<section class="panel wide"><h2>Sales over time</h2><p class="note">${esc(peak)}</p>
<svg class="trend" viewBox="0 0 1000 200" preserveAspectRatio="none" role="img" aria-label="${esc(`${title}. ${peak}`)}"><polygon points="0,${y(0)} ${line} 1000,${y(0)}"/><polyline points="${line}"/></svg>
<div class="axis"><span>${esc(label(points[0].start))}</span><span>${esc(label(points[points.length - 1].start))}</span></div></section>`;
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
    bars("Sales by category", top10(s.byCategory), f.money),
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
