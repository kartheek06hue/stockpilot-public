import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { promisify } from "node:util";
import { gzip as compress } from "node:zlib";

const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
const root = resolve(process.env.STOCKPILOT_EXPORT_DIR || "out");
const host = process.env.STOCKPILOT_HOST || "127.0.0.1";
const port = Number(process.env.PORT || 3000);
const gzip = promisify(compress);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml", ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8", ".ico": "image/x-icon", ".json": "application/json",
};

createServer(async (req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url || "/", "http://localhost").pathname);
  } catch {
    res.writeHead(400).end("Invalid path");
    return;
  }
  if (base && pathname === base) {
    res.writeHead(308, { location: base + "/" }).end();
    return;
  }
  const relative = pathname.slice(base.length);
  const filepath = resolve(root, "." + (extname(relative) ? relative : relative.replace(/\/?$/, "/index.html")));
  try {
    if ((base && !pathname.startsWith(base + "/")) || !filepath.startsWith(root + sep)) {
      throw new Error("Path outside export");
    }
    const body = await readFile(filepath);
    const contentType = types[extname(filepath)] || "application/octet-stream";
    const headers = { "content-type": contentType };
    const compressible = /^(text\/|application\/json|image\/svg\+xml)/.test(contentType);
    const acceptGzip = /(?:^|,)\s*gzip\s*(?:,|$)/i.test(req.headers["accept-encoding"] || "");
    if (compressible) headers.vary = "Accept-Encoding";
    if (compressible && acceptGzip && body.byteLength > 1024) {
      const compressed = req.method === "HEAD" ? undefined : await gzip(body);
      res.writeHead(200, { ...headers, "content-encoding": "gzip" }).end(compressed);
      return;
    }
    res.writeHead(200, headers).end(req.method === "HEAD" ? undefined : body);
  } catch {
    const body = await readFile(resolve(root, "404.html")).catch(() => Buffer.from("Page not found"));
    res.writeHead(404, { "content-type": types[".html"] });
    res.end(req.method === "HEAD" ? undefined : body);
  }
}).listen(port, host, () => console.log(`StockPilot listening on http://${host}:${port}${base}/`));
