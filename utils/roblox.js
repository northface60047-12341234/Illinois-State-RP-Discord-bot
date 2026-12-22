const axios = require("axios");
const fetch = require("node-fetch");

const RATE_LIMIT_DELAY = 2000;
const CACHE_TTL_MS = 5 * 60 * 1000;

const DEFAULT_TIMEOUT_MS = 9000;
const DEFAULT_RETRIES = 3;
const DEFAULT_BACKOFF_MS = 600;
const CIRCUIT_FAILURE_THRESHOLD = 3;
const CIRCUIT_OPEN_MS = 30000;

let requestQueue = [];
let isProcessing = false;

const robloxCache = new Map();

const circuit = {
  failures: 0,
  openUntil: 0,
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const emptyResult = () => ({
  robloxId: null,
  username: null,
  displayName: null,
  created: null,
  headshot: null,
  avatar: null,
});

function isRetryableStatus(status) {
  return status === 408 || status === 429 || (status >= 500 && status <= 599);
}

async function robloxRequest(url, options = {}, config = {}) {
  const timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const retries = config.retries ?? DEFAULT_RETRIES;
  const backoffMs = config.backoffMs ?? DEFAULT_BACKOFF_MS;
  const allowStatuses = config.allowStatuses ?? [];

  if (circuit.openUntil && Date.now() < circuit.openUntil) {
    const error = new Error("Roblox circuit breaker open");
    error.code = "ROBLOX_CIRCUIT_OPEN";
    throw error;
  }

  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    const start = Date.now();

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });
      clearTimeout(timeout);

      if (!response.ok && isRetryableStatus(response.status) && attempt < retries) {
        await delay(backoffMs * Math.pow(2, attempt));
        continue;
      }

      if (!response.ok && !allowStatuses.includes(response.status)) {
        const error = new Error(`Roblox request failed with status ${response.status}`);
        error.status = response.status;
        throw error;
      }

      circuit.failures = 0;
      return { response, durationMs: Date.now() - start };
    } catch (error) {
      clearTimeout(timeout);

      const isTimeout = error.name === "AbortError";
      const status = error.status;
      const retryable = isTimeout || isRetryableStatus(status);

      lastError = error;
      if (isTimeout) lastError.code = "ROBLOX_TIMEOUT";

      if (retryable && attempt < retries) {
        await delay(backoffMs * Math.pow(2, attempt));
        continue;
      }

      circuit.failures += 1;
      if (circuit.failures >= CIRCUIT_FAILURE_THRESHOLD) {
        circuit.openUntil = Date.now() + CIRCUIT_OPEN_MS;
        console.warn("[ROBLOX] Circuit breaker opened.");
        console.warn("[ROBLOX] Circuit:", {
          failures: circuit.failures,
          openUntil: circuit.openUntil,
        });
      }

      throw lastError;
    }
  }

  throw lastError || new Error("Roblox request failed");
}

async function robloxRequestJson(url, options = {}, config = {}) {
  const { response, durationMs } = await robloxRequest(url, options, config);
  const data = await response.json();
  return { data, status: response.status, durationMs };
}

async function fetchRobloxProfile(robloxId) {
  let username = null;
  let displayName = null;
  let created = null;
  let headshot = null;
  let avatar = null;

  try {
    const res = await axios.get(`https://users.roblox.com/v1/users/${robloxId}`);
    username = res.data?.name ?? null;
    displayName = res.data?.displayName ?? null;
    created = res.data?.created ?? null;
  } catch (e) {
    console.error("Roblox user fetch error:", e?.message || e);
  }

  try {
    const res = await axios.get(
      `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${robloxId}&size=150x150&format=Png&isCircular=false`,
    );
    headshot = res.data?.data?.[0]?.imageUrl ?? null;
  } catch (e) {
    console.error("Roblox headshot fetch error:", e?.message || e);
  }

  try {
    const res = await axios.get(
      `https://thumbnails.roblox.com/v1/users/avatar?userIds=${robloxId}&size=352x352&format=Png`,
    );
    avatar = res.data?.data?.[0]?.imageUrl ?? null;
  } catch (e) {
    console.error("Roblox avatar fetch error:", e?.message || e);
  }

  return { robloxId, username, displayName, created, headshot, avatar };
}

async function processQueue() {
  if (isProcessing || requestQueue.length === 0) return;

  isProcessing = true;
  const { userId, interaction, client, silent, resolve } = requestQueue.shift();

  try {
    const now = Date.now();
    const cached = robloxCache.get(userId);

    if (cached && cached.expiresAt > now) {
      resolve(cached.data);
      isProcessing = false;
      processQueue();
      return;
    }

    const guildId = interaction?.guildId ?? interaction?.guild?.id ?? null;

    const { data, status, durationMs } = await robloxRequestJson(
      `https://api.docksys.xyz/api/v1/public/discord-to-roblox?discordId=${encodeURIComponent(
        userId,
      )}&guildId=${encodeURIComponent(guildId ?? "")}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${client?.config?.API_KEY}`,
          "Content-Type": "application/json",
        },
      },
      { timeoutMs: 9000, retries: 2 },
    );

    if (interaction?.metrics) {
      interaction.metrics.timings = interaction.metrics.timings || {};
      interaction.metrics.timings.robloxLookupMs = durationMs;
    }

    if (status >= 400 || !data?.data?.robloxId) {
      if (!silent) {
        console.log("[DOCK] User is not verified with Dock (no linked Roblox account found).");
      }
      resolve(emptyResult());
    } else {
      const robloxId = data.data.robloxId;
      const profile = await fetchRobloxProfile(robloxId);

      robloxCache.set(userId, {
        data: profile,
        expiresAt: now + CACHE_TTL_MS,
      });

      resolve(profile);
    }
  } catch (e) {
    console.error("Error fetching Roblox info:", e);

    if (!silent) {
      console.log("[DOCK] Failed to fetch Roblox info (temporary error).");
    }

    resolve(emptyResult());
  }

  await delay(RATE_LIMIT_DELAY);
  isProcessing = false;
  processQueue();
}

async function getRobloxInfo(userId, interaction, client, options = {}) {
  const silent = typeof options === "object" ? (options.silent ?? false) : false;

  return new Promise((resolve) => {
    requestQueue.push({ userId, interaction, client, silent, resolve });
    processQueue();
  });
}

module.exports = { getRobloxInfo };