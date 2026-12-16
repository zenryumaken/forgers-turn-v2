// Minimal static server for THE FORGER'S TURN.
// Usage: bun serve.ts [port]   (defaults to 8137)
// Serves the repository root so game/index.html and screenshots/ resolve.

const root = new URL(".", import.meta.url).pathname;
const port = Number(process.argv[2] ?? 8137);

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".md": "text/markdown; charset=utf-8",
};

function contentType(path: string): string {
  const dot = path.lastIndexOf(".");
  return MIME[dot >= 0 ? path.slice(dot) : ""] ?? "application/octet-stream";
}

async function handle(req: Request): Promise<Response> {
  const url = new URL(req.url);
  let path = decodeURIComponent(url.pathname);
  if (path === "/") path = "/game/index.html";
  // Block path traversal outside the repo root.
  const filePath = root + path.replace(/^\/+/, "");
  if (!filePath.startsWith(root)) return new Response("Forbidden", { status: 403 });
  try {
    const { readFile } = await import("node:fs/promises");
    const data = await readFile(filePath);
    return new Response(data, { headers: { "content-type": contentType(filePath) } });
  } catch {
    return new Response("Not found: " + path, { status: 404 });
  }
}

// Prefer Bun.serve when available; fall back to node:http.
const bun = (globalThis as { Bun?: { serve: (opts: unknown) => unknown } }).Bun;
if (bun) {
  bun.serve({ port, fetch: handle });
} else {
  const { createServer } = await import("node:http");
  createServer(async (req, res) => {
    const response = await handle(
      new Request(`http://localhost:${port}${req.url ?? "/"}`),
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  }).listen(port);
}

console.log(`THE FORGER'S TURN serving at http://localhost:${port}/game/index.html`);
console.log("Staged screenshots: ?shot=cover | ?shot=map | ?shot=late | ?shot=accuse");
