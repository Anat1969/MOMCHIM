// The cloud store. No login, ever: reads are open, and every write goes through a
// checked database function (momchim_save / momchim_remove). Deleting is soft.
// The key below is the project's publishable key; it is safe in the browser because
// the tables refuse direct writes.
import { createClient } from "@supabase/supabase-js";

export const SUPABASE_URL = "https://ktqmwpbzcnzkhjskqisy.supabase.co";
export const SUPABASE_KEY = "sb_publishable_IkreG7naPa1h-d4kGp1gpA_sLU4tg5q";

const BUCKET = "momchim-files";
const FILE_PREFIX = "stored-file:";

const TABLES = {
  Persona: "momchim_personas",
  ChatSession: "momchim_chat_sessions",
  Message: "momchim_messages",
  UploadedDocument: "momchim_uploaded_documents",
  Output: "momchim_outputs",
};

export const ENTITY_NAMES = Object.keys(TABLES);

const db = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } });

const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, "0")).join("");

function fail(error, what) {
  throw new Error(`${what} נכשל: ${error.message}`);
}

// ─── "נשמר": every write reports its state, so the bar can show it ─────────────
const saveListeners = new Set();
let pending = 0;
function report(state) {
  saveListeners.forEach((fn) => fn(state));
}
export function onSaveState(fn) {
  saveListeners.add(fn);
  return () => saveListeners.delete(fn);
}
async function tracked(run) {
  pending += 1;
  report("saving");
  try {
    const out = await run();
    pending -= 1;
    if (!pending) report("saved");
    return out;
  } catch (e) {
    pending -= 1;
    report("error");
    throw e;
  }
}

/** "-updated_date" means newest first; "created_date" means oldest first. */
function applySort(query, sort) {
  if (!sort) return query;
  const desc = sort.startsWith("-");
  return query.order(desc ? sort.slice(1) : sort, { ascending: !desc });
}

const live = (table) => db.from(table).select("*").is("deleted_at", null);

function makeEntity(name) {
  const table = TABLES[name];
  const save = (id, values) =>
    tracked(async () => {
      const { data, error } = await db.rpc("momchim_save", { p_entity: name, p_id: id, p_data: values });
      if (error) fail(error, "השמירה");
      return data;
    });
  return {
    async list(sort) {
      const { data, error } = await applySort(live(table), sort);
      if (error) fail(error, "הטעינה");
      return data ?? [];
    },
    async filter(query = {}, sort) {
      let q = live(table);
      for (const [k, v] of Object.entries(query)) q = q.eq(k, v);
      const { data, error } = await applySort(q, sort);
      if (error) fail(error, "הטעינה");
      return data ?? [];
    },
    async get(id) {
      const { data, error } = await live(table).eq("id", id).maybeSingle();
      if (error) fail(error, "הטעינה");
      return data;
    },
    create(values) {
      const { id, ...rest } = values;
      return save(id || newId(), rest);
    },
    update(id, patch) {
      return save(id, patch);
    },
    delete(id) {
      return tracked(async () => {
        const { error } = await db.rpc("momchim_remove", { p_entity: name, p_id: id });
        if (error) fail(error, "המחיקה");
      });
    },
  };
}

export const entities = Object.fromEntries(ENTITY_NAMES.map((n) => [n, makeEntity(n)]));

// ─── Files ──────────────────────────────────────────────────────────────────

export const isStoredFileUrl = (url) => typeof url === "string" && url.startsWith(FILE_PREFIX);

export function uploadFile(file) {
  return tracked(async () => {
    const id = newId();
    const { error } = await db.storage.from(BUCKET).upload(id, file, {
      contentType: file.type || "application/octet-stream",
      upsert: true,
    });
    if (error) fail(error, "העלאת הקובץ");
    return { file_url: FILE_PREFIX + id };
  });
}

/** Returns { blob, name, type } for a stored file or any plain http(s) URL. */
export async function getFile(url) {
  if (!isStoredFileUrl(url)) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`לא ניתן לטעון את הקובץ (${res.status})`);
    const blob = await res.blob();
    return { blob, name: url.split("/").pop(), type: blob.type };
  }
  const id = url.slice(FILE_PREFIX.length);
  const { data, error } = await db.storage.from(BUCKET).download(id);
  if (error) fail(error, "טעינת הקובץ");
  return { blob: data, name: id, type: data.type };
}
