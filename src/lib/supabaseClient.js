import { createClient } from "@supabase/supabase-js";
import { auditExport } from "./privacyGuard.js";
const url = import.meta.env.VITE_SUPABASE_URL,
  key = import.meta.env.VITE_SUPABASE_ANON_KEY;
const db =
  url && key
    ? createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
        global: {
          fetch: (u, o) =>
            fetch(u, { ...o, signal: AbortSignal.timeout(6000) }),
        },
      })
    : null;
const store = "asip_review_records_v1",
  onConflict = "session_id,reviewer_id,review_mode,clip_id";
export const identity = (r) =>
  JSON.stringify(onConflict.split(",").map((k) => r[k]));
function read(k) {
  try {
    return JSON.parse(localStorage.getItem(k) || "[]").filter(
      (r) => auditExport([r]).ok,
    );
  } catch {
    return [];
  }
}
export const cached = () => read(store);
const merge = (...lists) =>
  Array.from(new Map(lists.flat().map((r) => [identity(r), r])).values()).sort(
    (a, b) => Date.parse(b.updated_at) - Date.parse(a.updated_at),
  );
const pending = store + "_pending";
function mirror(rows, queue) {
  localStorage.setItem(pending, JSON.stringify(queue));
  localStorage.setItem(store, JSON.stringify(rows));
}
let chain = Promise.resolve();
export function sync(record) {
  const work = async () => {
    let queue = read(pending),
      rows = merge(cached(), queue);
    if (record) {
      if (!auditExport([record]).ok) throw Error("Blocked");
      queue = merge(queue, [record]);
      rows = merge(rows, [record]);
      mirror(rows, queue);
    }
    if (db)
      try {
        const table = db.from("review_records");
        if (queue.length) {
          const { error } = await table.upsert(queue, { onConflict });
          if (error) throw error;
          queue = [];
          mirror(rows, queue);
        }
        const remote = [];
        for (let start = 0; ; start += 1000) {
          const { data, error } = await table
            .select("*")
            .order("updated_at", { ascending: false })
            .order("id")
            .range(start, start + 999);
          if (error) throw error;
          for (const { id, ...row } of data)
            if (auditExport([row]).ok) remote.push(row);
          if (data.length < 1000) break;
        }
        rows = merge(rows, remote);
        mirror(rows, queue);
        return { rows, cloud: true };
      } catch {
        /* Retain pending writes for next refresh. */
      }
    return { rows, cloud: false };
  };
  chain = chain.then(work, work);
  return chain;
}
