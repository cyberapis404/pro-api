const path = require("path");
const config = require("../config");

const TYPES = ["video", "audio", "image", "text"];
const EXTENSIONS = {
  video: new Set([".mp4", ".webm", ".mov", ".m4v"]),
  audio: new Set([".mp3", ".m4a", ".wav", ".ogg", ".aac", ".flac"]),
  image: new Set([".jpg", ".jpeg", ".png", ".gif", ".webp", ".avif"]),
  text: new Set([".txt", ".json", ".md", ".csv"])
};

let treeCache = { at: 0, items: null };
const CACHE_MS = 60_000;

function getConfig() {
  const { owner, repo, branch = "main" } = config;
  if (!owner || !repo || owner.startsWith("YOUR_") || repo.startsWith("YOUR_")) {
    const error = new Error("আগে config.js ফাইলে GitHub username ও repository name বসান।");
    error.status = 503;
    throw error;
  }
  return { owner, repo, branch };
}

function rawUrl(filePath) {
  const cfg = getConfig();
  return `https://raw.githubusercontent.com/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/${encodeURIComponent(cfg.branch)}/${filePath.split("/").map(encodeURIComponent).join("/")}`;
}

async function getTree(force = false) {
  const cfg = getConfig();
  if (!force && treeCache.items && Date.now() - treeCache.at < CACHE_MS) return treeCache.items;
  const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/git/trees/${encodeURIComponent(cfg.branch)}?recursive=1`;
  const response = await fetch(url, { headers: { Accept: "application/vnd.github+json", "User-Agent": "Cyber-GitHub-Public-Media-API" } });
  if (!response.ok) {
    const error = new Error(`Public GitHub repository/tree request failed (${response.status}). Check config.js, repository visibility and branch.`);
    error.status = response.status === 404 ? 404 : 502;
    throw error;
  }
  const body = await response.json();
  if (body.truncated) {
    const error = new Error("GitHub file tree is too large and was truncated. Split files into smaller repositories.");
    error.status = 502;
    throw error;
  }
  const items = (body.tree || []).filter((item) => item.type === "blob" && item.path.startsWith("media/")).map((item) => {
    const parts = item.path.split("/");
    const type = parts[1];
    const ext = path.extname(item.path).toLowerCase();
    if (!TYPES.includes(type) || !EXTENSIONS[type].has(ext)) return null;
    return { id: item.sha, type, name: path.basename(item.path), path: item.path, size: item.size, sha: item.sha };
  }).filter(Boolean);
  treeCache = { at: Date.now(), items };
  return items;
}

function publicItem(item, req) {
  const route = item.type === "text" ? "text/read" : `file/${item.type}`;
  const relative = item.path.slice(`media/${item.type}/`.length).split("/").map(encodeURIComponent).join("/");
  return { ...item, url: `${req.protocol}://${req.get("host")}/${route}/${relative}` };
}
async function itemsOf(type, req) { return (await getTree()).filter((item) => item.type === type).map((item) => publicItem(item, req)); }
function pickRandom(items) { return items.length ? items[Math.floor(Math.random() * items.length)] : null; }
function sendList(res, type, data) { return res.json({ success: true, type, total: data.length, data }); }
async function randomOf(type, req, res) {
  const item = pickRandom(await itemsOf(type, req));
  if (!item) return res.status(404).json({ success: false, message: `No ${type} files found in media/${type}/.` });
  return res.json({ success: true, type, data: item });
}
async function allOf(type, req, res) { return sendList(res, type, await itemsOf(type, req)); }

exports.home = (req, res) => res.json({ name: "Cyber GitHub Public Media API", version: "4.0.0", storage: "Public GitHub repository (read-only)", folders: ["media/video/", "media/audio/", "media/image/", "media/text/"], endpoints: ["/video", "/video/all", "/audio", "/audio/all", "/image", "/image/all", "/text", "/text/all", "/search?q=word", "/info"] });
exports.health = async (req, res) => { try { const all = await getTree(); res.json({ success: true, githubConnected: true, repositoryConfigured: true, totalFiles: all.length }); } catch (e) { res.status(e.status || 500).json({ success: false, githubConnected: false, message: e.message }); } };
exports.info = async (req, res) => { try { const all = await getTree(); const counts = Object.fromEntries(TYPES.map((type) => [type, all.filter((item) => item.type === type).length])); const cfg = getConfig(); res.json({ success: true, repository: `${cfg.owner}/${cfg.repo}`, branch: cfg.branch, total: all.length, counts, folders: ["media/video/", "media/audio/", "media/image/", "media/text/"] }); } catch (e) { res.status(e.status || 500).json({ success: false, message: e.message }); } };
exports.randomVideo = (req, res) => randomOf("video", req, res).catch((e) => res.status(e.status || 500).json({ success: false, message: e.message }));
exports.allVideos = (req, res) => allOf("video", req, res).catch((e) => res.status(e.status || 500).json({ success: false, message: e.message }));
exports.randomAudio = (req, res) => randomOf("audio", req, res).catch((e) => res.status(e.status || 500).json({ success: false, message: e.message }));
exports.allAudio = (req, res) => allOf("audio", req, res).catch((e) => res.status(e.status || 500).json({ success: false, message: e.message }));
exports.randomImage = (req, res) => randomOf("image", req, res).catch((e) => res.status(e.status || 500).json({ success: false, message: e.message }));
exports.allImages = (req, res) => allOf("image", req, res).catch((e) => res.status(e.status || 500).json({ success: false, message: e.message }));
exports.randomText = (req, res) => randomOf("text", req, res).catch((e) => res.status(e.status || 500).json({ success: false, message: e.message }));
exports.allTexts = (req, res) => allOf("text", req, res).catch((e) => res.status(e.status || 500).json({ success: false, message: e.message }));
exports.search = async (req, res) => { try { const q = String(req.query.q || "").trim().toLowerCase(); if (!q) return res.status(400).json({ success: false, message: "Provide q, for example /search?q=cat" }); const results = (await getTree()).filter((item) => `${item.name} ${item.path} ${item.type}`.toLowerCase().includes(q)).map((item) => publicItem(item, req)); res.json({ success: true, query: q, total: results.length, data: results }); } catch (e) { res.status(e.status || 500).json({ success: false, message: e.message }); } };

// Public media is served directly by GitHub's raw-content host.
exports.serveFile = async (req, res) => {
  try {
    const type = String(req.params.type || "").toLowerCase();
    if (!["video", "audio", "image"].includes(type)) return res.status(400).json({ success: false, message: "Use video, audio, or image." });
    const relative = (req.params[0] || "").split("/").map((p) => decodeURIComponent(p)).join("/");
    const target = `media/${type}/${relative}`;
    const item = (await getTree()).find((entry) => entry.path === target && entry.type === type);
    if (!item) return res.status(404).json({ success: false, message: "File not found." });
    return res.redirect(302, rawUrl(item.path));
  } catch (e) { return res.status(e.status || 500).json({ success: false, message: e.message }); }
};
exports.serveText = async (req, res) => {
  try {
    const relative = (req.params[0] || "").split("/").map((p) => decodeURIComponent(p)).join("/");
    const target = `media/text/${relative}`;
    const item = (await getTree()).find((entry) => entry.path === target && entry.type === "text");
    if (!item) return res.status(404).json({ success: false, message: "Text file not found." });
    const response = await fetch(rawUrl(item.path));
    if (!response.ok) return res.status(502).json({ success: false, message: "Could not read text from public GitHub." });
    const content = await response.text();
    res.type(path.extname(item.path) === ".json" ? "application/json" : "text/plain").send(content);
  } catch (e) { res.status(e.status || 500).json({ success: false, message: e.message }); }
};
