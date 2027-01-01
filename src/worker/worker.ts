import { type Filters, type Options, Session } from "../app/session";
import { readCsv, ReadError } from "../data/read";

export type Request = { id: number } & (
  | { type: "open"; file: File }
  | { type: "sheet"; name: string }
  | { type: "query"; filters: Filters }
  | { type: "remap"; options: Options; filters: Filters }
  | { type: "export"; filters: Filters }
);
export type Reply = { id: number } & (
  | { type: "ready" | "view"; view: ReturnType<Session["view"]> }
  | { type: "csv"; csv: string }
  | { type: "sheets"; names: string[] }
  | { type: "error"; code: string }
);

let session: Session | null = null;
let book: ReturnType<typeof import("../data/xlsx").openWorkbook> | null = null;
const noFilters: Filters = { from: "", to: "", category: "", region: "", search: "", page: 1 };

// A worker that was not given a file serves the sample.
async function current() {
  return (session ??= new Session((await import("virtual:sample")).default, true));
}

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  const reply = (message: Reply) => self.postMessage(message);
  const { id } = data;
  try {
    if (data.type === "open" || data.type === "sheet") {
      if (data.type === "open") {
        const bytes = new Uint8Array(await data.file.arrayBuffer());
        if (/\.xlsx$/i.test(data.file.name)) {
          // The Excel reader is downloaded only here.
          book = (await import("../data/xlsx")).openWorkbook(bytes);
          if (book.names.length > 1) return reply({ id, type: "sheets", names: book.names });
        } else session = new Session(readCsv(bytes));
      }
      if (book) session = new Session(book.read(data.type === "sheet" ? data.name : book.names[0]));
      return reply({ id, type: "ready", view: session!.view(noFilters) });
    }
    const active = await current();
    if (data.type === "export") return reply({ id, type: "csv", csv: active.export(data.filters) });
    if (data.type === "remap") active.update(data.options);
    reply({ id, type: data.type === "remap" ? "ready" : "view", view: active.view(data.filters) });
  } catch (error) {
    reply({ id, type: "error", code: error instanceof ReadError ? error.code : "unknown" });
  }
};
