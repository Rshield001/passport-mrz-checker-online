import { parseMrz } from "./core.js";

const inputs = [{"id": "mrz", "type": "textarea"}];
const argIds = ["mrz"];
const out = document.getElementById("out");

function readFileBytes(file) {
  return file.arrayBuffer().then((b) => new Uint8Array(b));
}

async function readImage(file) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(bitmap, 0, 0, w, h);
  return [w, h, ctx.getImageData(0, 0, w, h).data];
}

async function value(def) {
  const el = document.getElementById(def.id);
  switch (def.type) {
    case "number": return Number(el.value);
    case "json": return JSON.parse(el.value);
    case "file-bytes": {
      if (!el.files.length) throw new Error("Choose a file first.");
      return readFileBytes(el.files[0]);
    }
    case "file-image": {
      if (!el.files.length) throw new Error("Choose an image first.");
      return readImage(el.files[0]);
    }
    default: return el.value;
  }
}

async function run() {
  try {
    const values = {};
    for (const def of inputs) values[def.id] = await value(def);
    const args = argIds.flatMap((id) => (inputs.find((d) => d.id === id).type === "file-image" ? values[id] : [values[id]]));
    const result = parseMrz(...args);
    out.className = "";
    out.textContent = JSON.stringify(result, null, 2);
  } catch (e) {
    out.className = "err";
    out.textContent = String(e.message || e);
  }
}

document.getElementById("form").addEventListener("submit", (ev) => {
  ev.preventDefault();
  run();
});
if (!inputs.some((d) => d.type.startsWith("file"))) run();
