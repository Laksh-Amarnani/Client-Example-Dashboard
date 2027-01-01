import "../styles.css";
import "virtual:brand.css";
import { brand } from "../brand.config";
import { formats } from "../render/format";
import * as render from "../render/view";
import type { Reply, Request } from "../worker/worker";
import { type Filters, NO_FILTERS, type View } from "./session";

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const form = $<HTMLFormElement>("filters");
const search = $<HTMLInputElement>("search");

let filters: Filters = { ...NO_FILTERS };
let latest = 0;
let worker: Worker | null = null;

function send(message: Omit<Request, "id" | "filters"> & { type: Request["type"] }) {
  if (!worker) {
    worker = new Worker(new URL("../worker/worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<Reply>) => receive(data);
  }
  worker.postMessage({ ...message, filters, id: ++latest });
}

function receive(reply: Reply) {
  if (reply.id !== latest) return; // an older request
  if (reply.type === "view") show(reply.view);
  else if (reply.type === "csv") download(reply.csv);
  else $("message").textContent = "Something went wrong. Please reload the page.";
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
form.addEventListener("reset", () => {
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
