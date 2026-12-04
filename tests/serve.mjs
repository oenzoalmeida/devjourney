/* Servidor estático de teste que aplica os cabeçalhos do arquivo _headers (como Cloudflare Pages). */
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
let root = path.resolve(process.argv[2] || ".."); let port = Number(process.argv[3] || 8765);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".wasm": "application/wasm", ".webmanifest": "application/manifest+json", ".data": "application/octet-stream", ".zip": "application/zip" };
function parseHeaders(text) { const rules = []; let cur = null; for (const line of text.split("\n")) { if (!line.trim()) continue; if (!/^\s/.test(line)) { cur = { pat: line.trim(), h: {} }; rules.push(cur); } else { const i = line.indexOf(":"); cur.h[line.slice(0, i).trim()] = line.slice(i + 1).trim(); } } return rules; }
let rules = [];
const match = (pat, p) => new RegExp("^" + pat.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*") + "$").test(p);
export function start(r, p) {
  if (r) root = path.resolve(r); if (p) port = p;
  rules = fs.existsSync(path.join(root, "_headers")) ? parseHeaders(fs.readFileSync(path.join(root, "_headers"), "utf8")) : [];
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname); if (p.endsWith("/")) p += "index.html";
    const f = path.join(root, p); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end("nf"); return; }
    const h = { "Content-Type": types[path.extname(f)] || "application/octet-stream" };
    for (const r of rules) if (match(r.pat, p)) Object.assign(h, r.h);
    if (p.startsWith("/js/workers/")) { for (const r of rules) if (r.pat === p) Object.assign(h, r.h); }
    res.writeHead(200, h); fs.createReadStream(f).pipe(res);
  });
  return new Promise((ok) => srv.listen(port, "127.0.0.1", () => ok(srv)));
}
if (import.meta.url === "file://" + process.argv[1]) { await start(); console.log("http://127.0.0.1:" + port); }
