import "../styles.css";
import "virtual:brand.css";
import { brand } from "../brand.config";
import { formats } from "../render/format";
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
    if (reply.type !== "ready") return;
    worker?.terminate();
    worker = candidate.worker;
    $("source").textContent = `Your file: ${candidate.name}`;
    $("back").hidden = false;
    candidate = null;
    say("");
    return adopt(reply.view);
  }
  if (from !== worker || reply.id !== latest) return; // an older request
  if (reply.type === "csv") download(reply.csv);
  else if (reply.type === "ready") adopt(reply.view);
  else show(reply.view);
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
  show(view);
}

function show(view: View) {
  const f = formats(brand.locale, brand.currency, view.symbol);
  const empty = view.summary.records === 0;
  $("nothing").hidden = !empty;
  $("results").hidden = empty;
  $("cards").innerHTML = render.cards(view, f);
  $("charts").innerHTML = render.insightList(view) + render.charts(view, f);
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
