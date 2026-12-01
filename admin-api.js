const fs = require("fs");
const path = require("path");

const ALLOWED_FOLDERS = new Set(["icons", "logos", "projects"]);
const ALLOWED_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg"]);
const MAX_JSON_BYTES = 2 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(body);
}

function readRequestBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    req.on("data", (chunk) => {
      if (settled) return;
      total += chunk.length;
      if (total > maxBytes) {
        settled = true;
        const err = new Error("Payload too large");
        err.statusCode = 413;
        reject(err);
        req.pause();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (!settled) {
        settled = true;
        resolve(Buffer.concat(chunks).toString("utf8"));
      }
    });
    req.on("error", (err) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    });
  });
}

function listAssetsRecursive(baseDir, currentDir, results) {
  if (!fs.existsSync(currentDir)) return;
  const entries = fs.readdirSync(currentDir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      listAssetsRecursive(baseDir, fullPath, results);
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, fullPath).split(path.sep).join("/");
      const folder = rel.includes("/") ? rel.split("/")[0] : "";
      results.push({
        path: `/assets/${rel}`,
        folder,
        name: entry.name,
      });
    }
  }
}

function createAdminApiMiddleware(rootDir) {
  const srcProfilePath = path.join(rootDir, "src", "profile.json");
  const siteProfilePath = path.join(rootDir, "_site", "profile.json");
  const srcAssetsDir = path.join(rootDir, "src", "assets");
  const siteAssetsDir = path.join(rootDir, "_site", "assets");

  return async function adminApiMiddleware(req, res, next) {
    const reqUrl = new URL(req.url || "/", "http://localhost");
    const pathname = reqUrl.pathname;

    if (!pathname.startsWith("/api/")) {
      return next();
    }

    try {
      if (pathname === "/api/health" && req.method === "GET") {
        return sendJson(res, 200, { ok: true, mode: "local-dev" });
      }

      if (pathname === "/api/profile" && req.method === "GET") {
        const raw = fs.readFileSync(srcProfilePath, "utf8");
        return sendJson(res, 200, JSON.parse(raw));
      }

      if (pathname === "/api/profile" && (req.method === "POST" || req.method === "PUT")) {
        const rawBody = await readRequestBody(req, MAX_JSON_BYTES);
        const parsed = JSON.parse(rawBody);
        if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) || !parsed.profile || typeof parsed.profile !== "object") {
          return sendJson(res, 400, { ok: false, error: "Profile payload must be a JSON object containing a profile section." });
        }
        const formatted = JSON.stringify(parsed, null, 2) + "\n";
        fs.writeFileSync(srcProfilePath, formatted, "utf8");
        if (fs.existsSync(path.dirname(siteProfilePath))) {
          fs.writeFileSync(siteProfilePath, formatted, "utf8");
        }
        return sendJson(res, 200, { ok: true, savedAt: new Date().toISOString() });
      }

      if (pathname === "/api/assets" && req.method === "GET") {
        const assets = [];
        listAssetsRecursive(srcAssetsDir, srcAssetsDir, assets);
        assets.sort((a, b) => a.path.localeCompare(b.path));
        return sendJson(res, 200, { ok: true, assets });
      }

      if (pathname === "/api/upload-asset" && req.method === "POST") {
        const rawBody = await readRequestBody(req, MAX_UPLOAD_BYTES);
        const { folder, filename, dataUrl } = JSON.parse(rawBody);

        if (!ALLOWED_FOLDERS.has(folder)) {
          return sendJson(res, 400, { ok: false, error: "Invalid asset folder." });
        }
        const safeName = path.basename(String(filename || "")).replace(/[^a-zA-Z0-9._-]/g, "-");
        const ext = path.extname(safeName).toLowerCase();
        if (!safeName || !ALLOWED_EXTENSIONS.has(ext)) {
          return sendJson(res, 400, { ok: false, error: "Unsupported image file extension." });
        }

        const match = String(dataUrl || "").match(/^data:image\/[a-zA-Z0-9.+-]+;base64,(.+)$/);
        if (!match) {
          return sendJson(res, 400, { ok: false, error: "Invalid image data URL." });
        }

        const buffer = Buffer.from(match[1], "base64");
        const targetDir = path.join(srcAssetsDir, folder);
        fs.mkdirSync(targetDir, { recursive: true });
        fs.writeFileSync(path.join(targetDir, safeName), buffer);

        const siteTargetDir = path.join(siteAssetsDir, folder);
        if (fs.existsSync(siteAssetsDir)) {
          fs.mkdirSync(siteTargetDir, { recursive: true });
          fs.writeFileSync(path.join(siteTargetDir, safeName), buffer);
        }

        return sendJson(res, 200, { ok: true, path: `/assets/${folder}/${safeName}` });
      }

      return sendJson(res, 404, { ok: false, error: "Unknown API endpoint." });
    } catch (err) {
      const status = err.statusCode || (err instanceof SyntaxError ? 400 : 500);
      return sendJson(res, status, { ok: false, error: err.message || "Internal server error" });
    }
  };
}

module.exports = { createAdminApiMiddleware };