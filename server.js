"use strict";

const express = require("express");
const crypto = require("crypto");
const path = require("path");

const app = express();
app.set("trust proxy", true);

const PORT = process.env.PORT || 3000;

// Disable caching across responses to avoid skewing measurements
app.use((req, res, next) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("Expires", "0");
  next();
});

// Health
app.get(["/healthz", "/api/health"], (_req, res) => {
  res.json({ ok: true, now: Date.now() });
});

// Simple ping for latency
app.get("/api/ping", (_req, res) => {
  res.json({ now: Date.now() });
});

// Report detected client IPs
app.get("/api/ip", (req, res) => {
  const xff = req.headers["x-forwarded-for"] || null;
  res.json({
    ip: req.ip,
    ips: req.ips || [],
    xForwardedFor: xff,
    remoteAddress: req.socket?.remoteAddress || null,
  });
});

// Streaming download endpoint
// - If query `bytes` is provided, stream exactly that many bytes
// - Otherwise, stream indefinitely until client closes connection
app.get("/api/download", (req, res) => {
  res.setHeader("Content-Type", "application/octet-stream");
  res.setHeader("Connection", "keep-alive");

  const bytesParam = req.query.bytes;
  const chunkSize = 64 * 1024; // 64 KiB
  const randomChunk = crypto.randomBytes(chunkSize);

  // Ensure headers are sent immediately (for some proxies)
  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }

  // Stream exact number of bytes if requested
  if (bytesParam && !Array.isArray(bytesParam)) {
    let remaining = Number(bytesParam);
    if (!Number.isFinite(remaining) || remaining <= 0) {
      res.status(400).json({ error: "invalid bytes parameter" });
      return;
    }

    function writeExact() {
      while (remaining > 0) {
        const toWrite = remaining >= chunkSize ? randomChunk : randomChunk.subarray(0, remaining);
        const ok = res.write(toWrite);
        remaining -= toWrite.length;
        if (!ok) {
          res.once("drain", writeExact);
          return;
        }
      }
      res.end();
    }

    writeExact();
    return;
  }

  // Otherwise stream indefinitely as fast as possible until the client closes
  let streaming = true;
  function writeForever() {
    if (!streaming) return;
    let ok = true;
    while (ok && streaming) {
      ok = res.write(randomChunk);
    }
    if (streaming && !ok) {
      res.once("drain", writeForever);
    }
  }

  res.on("close", () => {
    streaming = false;
    // Best-effort end; ignore errors if already closed
    try {
      res.end();
    } catch (_) {}
  });

  writeForever();
});

// Upload sink: reads request body and reports bytes received
app.post("/api/upload", (req, res) => {
  let bytesReceived = 0;
  req.on("data", (chunk) => {
    bytesReceived += chunk.length;
  });
  req.on("end", () => {
    res.json({ bytesReceived });
  });
  req.on("aborted", () => {
    // Client cancelled; end quietly
    try {
      res.end();
    } catch (_) {}
  });
});

// Serve frontend
app.use(
  express.static(path.join(__dirname, "public"), {
    etag: false,
    lastModified: false,
    maxAge: 0,
    setHeaders: (res) => {
      res.setHeader("Cache-Control", "no-store");
    },
  })
);

// Fallback to index.html for root
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Internet Speed Test server listening on http://localhost:${PORT}`);
});
