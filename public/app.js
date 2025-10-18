const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const startBtn = $("#startBtn");
const stopBtn = $("#stopBtn");
const downloadSecondsInput = $("#downloadSeconds");
const downloadStreamsInput = $("#downloadStreams");
const uploadSecondsInput = $("#uploadSeconds");
const uploadStreamsInput = $("#uploadStreams");
const uploadSizeMiBInput = $("#uploadSizeMiB");

const latencyValueEl = $("#latencyValue");
const jitterValueEl = $("#jitterValue");
const downloadMbpsEl = $("#downloadMbps");
const downloadProgressEl = $("#downloadProgress");
const uploadMbpsEl = $("#uploadMbps");
const uploadProgressEl = $("#uploadProgress");
const serverAddressEl = $("#serverAddress");
const clientIpEl = $("#clientIp");

let globalAbort = null;
let running = false;

function formatMbps(bitsPerSecond) {
  const mbps = bitsPerSecond / 1_000_000;
  return mbps.toFixed(2);
}

function mean(values) {
  if (!values.length) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function stddev(values) {
  if (values.length < 2) return 0;
  const m = mean(values);
  const variance = mean(values.map((v) => (v - m) ** 2));
  return Math.sqrt(variance);
}

async function fetchIp() {
  try {
    const res = await fetch("/api/ip", { cache: "no-store" });
    const data = await res.json();
    clientIpEl.textContent = data.ip || data.remoteAddress || "unknown";
  } catch {
    clientIpEl.textContent = "unknown";
  }
}

function setServerAddress() {
  serverAddressEl.textContent = `${location.protocol}//${location.host}`;
}

async function testLatency(rounds = 10, warmups = 2) {
  const samples = [];
  for (let i = 0; i < rounds + warmups; i++) {
    const t0 = performance.now();
    // Avoid cached responses
    const res = await fetch(`/api/ping?_=${t0}`, { cache: "no-store" });
    await res.json();
    const t1 = performance.now();
    const rtt = t1 - t0;
    if (i >= warmups) samples.push(rtt);
  }
  const lat = mean(samples);
  const jit = stddev(samples);
  latencyValueEl.textContent = lat.toFixed(1);
  jitterValueEl.textContent = jit.toFixed(1);
  return { latencyMs: lat, jitterMs: jit };
}

async function testDownload({ durationSec, parallelStreams, onProgress }) {
  const controller = new AbortController();
  globalAbort = controller;

  let totalBytes = 0;
  const start = performance.now();
  const stopAt = start + durationSec * 1000;

  const streamTask = async () => {
    try {
      const res = await fetch(`/api/download?_=${Math.random()}`, {
        cache: "no-store",
        signal: controller.signal,
      });
      const reader = res.body.getReader();
      while (true) {
        const now = performance.now();
        if (now >= stopAt) break;
        const { done, value } = await reader.read();
        if (done) break;
        totalBytes += value.byteLength;
        if (onProgress) onProgress(totalBytes, (now - start) / (stopAt - start));
      }
    } catch (e) {
      // Abort or network error; ignore if stopping
    }
  };

  const tasks = Array.from({ length: parallelStreams }, () => streamTask());

  // End after duration
  const ticker = setInterval(() => {
    const p = Math.max(0, Math.min(100, ((performance.now() - start) / (durationSec * 1000)) * 100));
    if (onProgress) onProgress(totalBytes, p / 100);
  }, 200);

  await Promise.race([
    Promise.all(tasks),
    new Promise((resolve) => setTimeout(resolve, durationSec * 1000)),
  ]);
  clearInterval(ticker);
  controller.abort();

  const elapsedSec = (performance.now() - start) / 1000;
  const bitsPerSecond = (totalBytes * 8) / elapsedSec;
  return { bitsPerSecond, totalBytes, elapsedSec };
}

async function testUpload({ durationSec, parallelStreams, payloadSizeBytes, onProgress }) {
  const controller = new AbortController();
  globalAbort = controller;

  // Pre-generate payload once to avoid CPU bottlenecks
  const payload = new Uint8Array(payloadSizeBytes);
  crypto.getRandomValues(payload);

  let totalBytes = 0;
  const start = performance.now();
  const stopAt = start + durationSec * 1000;

  const loopPost = async () => {
    try {
      while (performance.now() < stopAt) {
        await fetch(`/api/upload?_=${Math.random()}`, {
          method: "POST",
          body: payload,
          headers: { "Content-Type": "application/octet-stream" },
          cache: "no-store",
          signal: controller.signal,
          keepalive: false, // allow large bodies
        });
        totalBytes += payloadSizeBytes;
        if (onProgress) onProgress(totalBytes, (performance.now() - start) / (stopAt - start));
      }
    } catch (e) {
      // Abort or network error; ignore if stopping
    }
  };

  const tasks = Array.from({ length: parallelStreams }, () => loopPost());

  const ticker = setInterval(() => {
    const p = Math.max(0, Math.min(100, ((performance.now() - start) / (durationSec * 1000)) * 100));
    if (onProgress) onProgress(totalBytes, p / 100);
  }, 200);

  await Promise.race([
    Promise.all(tasks),
    new Promise((resolve) => setTimeout(resolve, durationSec * 1000)),
  ]);
  clearInterval(ticker);
  controller.abort();

  const elapsedSec = (performance.now() - start) / 1000;
  const bitsPerSecond = (totalBytes * 8) / elapsedSec;
  return { bitsPerSecond, totalBytes, elapsedSec };
}

function setRunningState(isRunning) {
  running = isRunning;
  startBtn.disabled = isRunning;
  stopBtn.disabled = !isRunning;
}

function resetUi() {
  latencyValueEl.textContent = "—";
  jitterValueEl.textContent = "—";
  downloadMbpsEl.textContent = "—";
  uploadMbpsEl.textContent = "—";
  downloadProgressEl.textContent = "0";
  uploadProgressEl.textContent = "0";
}

startBtn.addEventListener("click", async () => {
  if (running) return;
  setRunningState(true);
  resetUi();

  const dlSeconds = Math.max(3, Number(downloadSecondsInput.value) || 10);
  const dlStreams = Math.max(1, Number(downloadStreamsInput.value) || 4);
  const ulSeconds = Math.max(3, Number(uploadSecondsInput.value) || 10);
  const ulStreams = Math.max(1, Number(uploadStreamsInput.value) || 4);
  const ulSizeMiB = Math.max(1, Number(uploadSizeMiBInput.value) || 8);

  try {
    await testLatency(10, 2);

    const dl = await testDownload({
      durationSec: dlSeconds,
      parallelStreams: dlStreams,
      onProgress: (bytes, frac) => {
        downloadProgressEl.textContent = Math.round(frac * 100).toString();
      },
    });
    downloadMbpsEl.textContent = formatMbps(dl.bitsPerSecond);

    const ul = await testUpload({
      durationSec: ulSeconds,
      parallelStreams: ulStreams,
      payloadSizeBytes: ulSizeMiB * 1024 * 1024,
      onProgress: (bytes, frac) => {
        uploadProgressEl.textContent = Math.round(frac * 100).toString();
      },
    });
    uploadMbpsEl.textContent = formatMbps(ul.bitsPerSecond);
  } catch (e) {
    console.error(e);
  } finally {
    setRunningState(false);
  }
});

stopBtn.addEventListener("click", () => {
  if (!running) return;
  try {
    globalAbort?.abort();
  } catch {}
  setRunningState(false);
});

setServerAddress();
fetchIp();
