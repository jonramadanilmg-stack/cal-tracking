// server/vercel/httpUtils.ts
var MAX_BODY_BYTES = 16 * 1024 * 1024;
function sendJson(res, statusCode, payload) {
  try {
    if (typeof res.status === "function" && typeof res.json === "function") {
      const statusRes = res.status(statusCode);
      if (statusRes && typeof statusRes.json === "function") {
        statusRes.json(payload);
        return;
      }
      res.json(payload);
      return;
    }
    const body = JSON.stringify(payload);
    res.statusCode = statusCode;
    if (typeof res.setHeader === "function") {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
    }
    if (typeof res.end === "function") {
      res.end(body);
    }
  } catch (err) {
    console.error("[sendJson error]", err);
    try {
      res.statusCode = statusCode;
      res.end(JSON.stringify(payload));
    } catch {
    }
  }
}

// server/vercel/health.ts
function handler(req, res) {
  try {
    if (req.method && req.method !== "GET" && req.method !== "HEAD") {
      sendJson(res, 405, { error: "Method not allowed." });
      return;
    }
    sendJson(res, 200, { ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Health check failed.";
    sendJson(res, 500, { error: message });
  }
}
export {
  handler as default
};
