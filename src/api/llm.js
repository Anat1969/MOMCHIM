// The experts answer through the app's own Edge Function (free Gemini first).
// No key in the browser, no setup, no payment.
import { SUPABASE_URL, SUPABASE_KEY, getFile } from "./supabase";

const ENDPOINT = `${SUPABASE_URL}/functions/v1/momchim-ai`;
const INLINE_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/gif", "image/webp"];

async function call(body) {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
    body: JSON.stringify(body),
  });
  const out = await res.json().catch(() => ({}));
  if (!res.ok || out.error) throw new Error(out.error || `שגיאה ${res.status}`);
  return out;
}

function isTextLike(name = "", type = "") {
  return /^text\//.test(type) || /\.(txt|md|csv|json)$/i.test(name);
}
function isDocx(name = "", type = "") {
  return /\.docx$/i.test(name) || type.includes("wordprocessingml");
}

async function docxToText(blob) {
  const { default: mammoth } = await import("mammoth/mammoth.browser");
  const { value } = await mammoth.extractRawText({ arrayBuffer: await blob.arrayBuffer() });
  return value;
}

function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

/** Turns an uploaded file into what the function accepts, or null if it can't be sent. */
async function fileToPart(url) {
  const { blob, name, type } = await getFile(url);
  const kind = /\.pdf$/i.test(name || "") ? "application/pdf" : type;
  if (INLINE_TYPES.includes(kind)) return { name, type: kind, data: await blobToBase64(blob) };
  if (isTextLike(name, type) || isDocx(name, type)) {
    return { name, text: isDocx(name, type) ? await docxToText(blob) : await blob.text() };
  }
  return null;
}

/** Returns the expert's answer as a string. */
export async function invokeLLM({ prompt, file_urls = [] }) {
  const files = (await Promise.all(file_urls.map(fileToPart))).filter(Boolean);
  const { text } = await call({ mode: "chat", prompt, files });
  return text;
}

/** Builds one of the four outputs from a conversation. Every fact points at a message. */
export function composeOutput({ kind, persona, messages }) {
  return call({ mode: "output", kind, persona, messages });
}

/** One Hebrew sentence that reads the insight, and an image prompt for it (1:1, no text in the picture). */
export function illustrationFor({ title, insight, blocks = [] }) {
  return call({ mode: "illustration", title, insight, blocks });
}

/** Text of an uploaded text / docx / csv file. */
export async function extractText({ file_url }) {
  try {
    const { blob, name, type } = await getFile(file_url);
    let text = "";
    if (isDocx(name, type)) text = await docxToText(blob);
    else if (isTextLike(name, type)) text = await blob.text();
    return text.trim()
      ? { status: "success", output: { text } }
      : { status: "error", details: "unsupported file type" };
  } catch (e) {
    return { status: "error", details: e.message };
  }
}
