import "../styles.css";
import "virtual:brand.css";
import { brand } from "../brand.config";
import { formats } from "../render/format";
import { columnPicker, notes, toMapping } from "../render/upload";
import * as render from "../render/view";
import type { Reply, Request } from "../worker/worker";
import { type Filters, NO_FILTERS, type Options, type View } from "./session";
import { checkFile, MESSAGES } from "./upload";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const form = $<HTMLFormElement>("filters");
const search = $<HTMLInputElement>("search");

let filters: Filters = { ...NO_FILTERS };
let latest = 0;
let worker: Worker | null = null;
// A new file gets its own worker, so a bad or cancelled one leaves the screen as it was.
let candidate: { worker: Worker; name: string } | null = null;

function start() {
  const next = new Worker(new URL("../worker/worker.ts", import.meta.url), { type: "module" });
  next.onmessage = ({ data }: MessageEvent<Reply>) => receive(next, data);
  next.onerror = () => fail(next, "unknown");
  return next;
}

type Body<T = Request> = T extends Request ? Omit<T, "id" | "filters"> : never;

function send(message: Body) {
  worker ??= start();
  worker.postMessage({ ...message, filters, id: ++latest });
}

function say(text: string, busy = false) {
  $("message").textContent = text;
  $("cancel").hidden = !busy;
}

function drop() {
  candidate?.worker.terminate();
  candidate = null;
  $("sheets").hidden = true;
}

function fail(from: Worker, code: string) {
  if (from === candidate?.worker) drop();
  say(MESSAGES[code] ?? MESSAGES.unknown);
}

function open(file: File) {
  drop();
  const problem = checkFile(file);
  if (problem) return say(MESSAGES[problem]);
  candidate = { worker: start(), name: file.name };
  say(`Reading ${file.name}…`, true);
  candidate.worker.postMessage({ type: "open", file, id: 0 });
}

function receive(from: Worker, reply: Reply) {
  if (reply.type === "error") return fail(from, reply.code);
  if (from === candidate?.worker) {
    if (reply.type === "sheets") {
      say("This file has several sheets. Choose one.", true);
      $<HTMLSelectElement>("sheet").innerHTML = render.choices("Choose a sheet", reply.names);
      $("sheets").hidden = false;
      return;
    }
    if (reply.type !== "ready") return;
    worker?.terminate();
    worker = candidate.worker;
    $("source").textContent = `Your file: ${candidate.name}`;
    useOwnTitle();
    $("back").hidden = false;
    candidate = null;
    $("sheets").hidden = true;
    $("yours").hidden = false;
    say("");
    return adopt(reply.view);
  }
  if (from !== worker || reply.id !== latest) return; // an older request
  if (reply.type === "csv") download(reply.csv);
  else if (reply.type === "sheets") return;
  else if (reply.type === "ready") adopt(reply.view);
  else show(reply.view);
}

let shown: View | null = null;

const OWN_TITLE = "Your Sales Dashboard";
const title = $("title");
const retitle = () => (document.title = title.textContent!);

/** The demo shop's name does not belong on someone else's data. "Back to sample" reloads, which restores it. */
function useOwnTitle() {
  if (title.isContentEditable) return; // keep the visitor's own wording for the next file
  title.textContent = OWN_TITLE;
  title.contentEditable = "plaintext-only";
  title.title = "Click to rename";
  retitle();
}
title.addEventListener("keydown", (e) => {
  if (e.key !== "Enter") return;
  e.preventDefault();
  title.blur();
});
title.addEventListener("blur", () => {
  if (!title.isContentEditable) return;
  title.textContent = title.textContent!.trim() || OWN_TITLE;
  retitle();
});

const tip = $("tip");
function place(hit: Element, y: number) {
  tip.textContent = hit.getAttribute("data-tip");
  tip.hidden = false;
  const box = hit.getBoundingClientRect();
  const left = box.left + box.width / 2 - tip.offsetWidth / 2;
  tip.style.left = `${Math.max(4, Math.min(left, document.documentElement.clientWidth - tip.offsetWidth - 4))}px`;
  tip.style.top = `${Math.max(4, y - tip.offsetHeight - 14)}px`;
}
function point(e: PointerEvent) {
  const hit = (e.target as Element).closest?.("[data-tip]");
  if (!hit) {
    if (e.type === "pointerdown" || e.pointerType === "mouse") tip.hidden = true;
    return;
  }
  place(hit, e.clientY);
}

// The keyboard walks the chart with the arrow keys, starting at the latest column.
let at = 0;
const focusedChart = () => (document.activeElement?.matches(".trend:focus-visible") ? document.activeElement : null);
function step(chart: Element, index: number) {
  const columns = chart.querySelectorAll("g[data-tip]");
  at = Math.max(0, Math.min(index, columns.length - 1));
  place(columns[at], columns[at].querySelector(".bar")!.getBoundingClientRect().top);
}
document.addEventListener("focusin", () => {
  const chart = focusedChart();
  if (chart) step(chart, Infinity);
});
document.addEventListener("focusout", () => (tip.hidden = true));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") tip.hidden = true;
  const chart = document.activeElement?.closest(".trend");
  const next = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: Infinity }[e.key];
  if (!chart || next === undefined) return;
  e.preventDefault();
  step(chart, next);
});
document.addEventListener("pointermove", point);
document.addEventListener("pointerdown", point);
document.addEventListener(
  "scroll",
  () => {
    const chart = focusedChart(); // focusing can itself scroll the page
    if (chart && !tip.hidden) step(chart, at); // move it with the column, but never reopen it
    else tip.hidden = true;
  },
  { passive: true },
);

$("filters-toggle").addEventListener("click", () => {
  const open = form.classList.toggle("open");
  $("filters-toggle").setAttribute("aria-expanded", String(open));
});

function remap(options: Options) {
  filters = { ...NO_FILTERS };
  send({ type: "remap", options });
}

/** New file or new column choices: filters start again. */
function adopt(view: View) {
  filters = { ...NO_FILTERS };
  search.value = "";
  form.reset();
  const { options, mapping } = view;
  for (const label of form.querySelectorAll<HTMLElement>("[data-for]"))
    label.hidden = mapping[label.dataset.for as "date" | "category" | "region"] === null;
  for (const input of form.querySelectorAll<HTMLInputElement>('input[type="date"]')) {
    input.min = options.minDate;
    input.max = options.maxDate;
  }
  (form.elements.namedItem("category") as HTMLSelectElement).innerHTML = render.choices("All categories", options.categories);
  (form.elements.namedItem("region") as HTMLSelectElement).innerHTML = render.choices("All regions", options.regions);
  $("columns").innerHTML = columnPicker(view);
  $("notes").innerHTML = notes(view);
  shown = view;
  $("day-row").hidden = view.dateOrder === null;
  $("repeat-row").hidden = view.report.duplicates === 0;
  $<HTMLInputElement>("repeats").checked = view.keepDuplicates;
  show(view);
}

function update(target: HTMLElement, html: string) {
  const next = document.createElement("template");
  next.innerHTML = html;
  if (next.innerHTML !== target.innerHTML) target.replaceChildren(next.content);
}

function show(view: View) {
  const f = formats(brand.locale, brand.currency, view.symbol);
  const empty = view.summary.records === 0;
  $("nothing").hidden = !empty;
  $("results").hidden = empty;
  // Replaced only when different, so searching and paging do not replay the animations.
  update($("cards"), render.cards(view, f));
  update($("charts"), render.insightList(view) + render.charts(view, f));
  $("table").innerHTML = render.table(view);
  $("page").textContent = render.pageLabel(view, f);
  $<HTMLButtonElement>("prev").disabled = view.table.page <= 1;
  $<HTMLButtonElement>("next").disabled = view.table.page >= view.table.pages;
  filters.page = view.table.page;
}

function download(csv: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  link.download = "sales.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function apply(change: Partial<Filters>) {
  filters = { ...filters, page: 1, ...change };
  send({ type: "query" });
}

form.addEventListener("change", () => apply(Object.fromEntries(new FormData(form)) as Partial<Filters>));
form.addEventListener("submit", (e) => e.preventDefault());
$("clear").addEventListener("click", () => {
  form.reset();
  search.value = "";
  apply(NO_FILTERS);
});

let typing: ReturnType<typeof setTimeout>;
search.addEventListener("input", () => {
  clearTimeout(typing);
  typing = setTimeout(() => apply({ search: search.value }), 200);
});
$("prev").addEventListener("click", () => apply({ page: filters.page - 1 }));
$("next").addEventListener("click", () => apply({ page: filters.page + 1 }));
$("export").addEventListener("click", () => send({ type: "export" }));

const picker = $<HTMLInputElement>("file");
$("upload").addEventListener("click", () => picker.click());
picker.addEventListener("change", () => {
  if (picker.files?.[0]) open(picker.files[0]);
  picker.value = ""; // so the same file can be chosen again
});
document.addEventListener("dragover", (e) => e.preventDefault());
document.addEventListener("drop", (e) => {
  e.preventDefault();
  if (e.dataTransfer?.files[0]) open(e.dataTransfer.files[0]);
});
$("cancel").addEventListener("click", () => {
  drop();
  say("");
});
$("back").addEventListener("click", () => location.reload());
$("sheet").addEventListener("change", () => {
  const name = $<HTMLSelectElement>("sheet").value;
  if (!name || !candidate) return;
  say(`Reading ${name}…`, true);
  candidate.worker.postMessage({ type: "sheet", name, id: 0 });
});
$("columns").addEventListener("change", () => {
  const values = Object.fromEntries([...$("columns").querySelectorAll("select")].map((s) => [s.name, s.value]));
  remap({ mapping: toMapping(values, shown!.columns.map((c) => c.name)) });
});
$("swap").addEventListener("click", () => remap({ dayFirst: !shown!.dateOrder!.dayFirst }));
$("repeats").addEventListener("change", () => remap({ keepDuplicates: $<HTMLInputElement>("repeats").checked }));
