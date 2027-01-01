import { type Filters, Session } from "../app/session";

export type Request = { id: number } & ({ type: "query"; filters: Filters } | { type: "export"; filters: Filters });
export type Reply = { id: number } & (
  | { type: "view"; view: ReturnType<Session["view"]> }
  | { type: "csv"; csv: string }
  | { type: "error"; code: string }
);

let session: Promise<Session> | null = null;
const sample = async () => new Session((await import("virtual:sample")).default, true);

self.onmessage = async ({ data }: MessageEvent<Request>) => {
  const reply = (message: Reply) => self.postMessage(message);
  const { id } = data;
  try {
    const current = await (session ??= sample());
    if (data.type === "query") reply({ id, type: "view", view: current.view(data.filters) });
    else reply({ id, type: "csv", csv: current.export(data.filters) });
  } catch {
    reply({ id, type: "error", code: "unknown" });
  }
};
