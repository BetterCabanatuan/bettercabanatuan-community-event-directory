#!/usr/bin/env node
import { spawn } from "node:child_process";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicPort = Number(process.env.PORT ?? process.env.PUBLIC_PORT ?? 8080);
const apiPort = Number(process.env.API_INTERNAL_PORT ?? 4000);
const webPort = Number(process.env.WEB_INTERNAL_PORT ?? 3001);

function run(command, args, extraEnv = {}) {
  const child = spawn(command, args, {
    cwd: root,
    env: { ...process.env, ...extraEnv },
    stdio: "inherit",
  });
  child.on("exit", (code, signal) => {
    if (signal) process.kill(process.pid, signal);
    if (code && code !== 0) process.exit(code);
  });
  return child;
}

function headerValue(value) {
  if (Array.isArray(value)) return value[0]?.trim() || "";
  return typeof value === "string" ? value.trim() : "";
}

function socketIp(req) {
  const raw = req.socket.remoteAddress || "";
  return raw.startsWith("::ffff:") ? raw.slice(7) : raw;
}

function resolveClientIp(req) {
  if (process.env.TRUST_CLOUDFLARE === "true") {
    const cfConnectingIp = headerValue(req.headers["cf-connecting-ip"]);
    if (cfConnectingIp) return cfConnectingIp;
  }

  const hops = Number(process.env.TRUST_PROXY_HOPS ?? 0);
  if (Number.isInteger(hops) && hops > 0) {
    const forwarded = headerValue(req.headers["x-forwarded-for"]);
    if (forwarded) {
      const parts = forwarded.split(",").map((part) => part.trim()).filter(Boolean);
      const index = Math.max(0, parts.length - hops);
      if (parts[index]) return parts[index];
    }
  }

  return socketIp(req) || "unknown";
}

function proxy(req, res, port) {
  const clientIp = resolveClientIp(req);
  const headers = { ...req.headers, host: `127.0.0.1:${port}` };
  delete headers["cf-connecting-ip"];
  delete headers["x-forwarded-for"];
  delete headers["x-real-ip"];
  headers["x-forwarded-for"] = clientIp;
  headers["x-real-ip"] = clientIp;
  if (process.env.TRUST_CLOUDFLARE === "true") {
    headers["cf-connecting-ip"] = clientIp;
  }
  const upstream = http.request(
    {
      hostname: "127.0.0.1",
      port,
      path: req.url,
      method: req.method,
      headers,
    },
    (upstreamRes) => {
      res.writeHead(upstreamRes.statusCode ?? 502, upstreamRes.headers);
      upstreamRes.pipe(res);
    }
  );

  upstream.on("error", () => {
    if (!res.headersSent) {
      res.writeHead(502, { "content-type": "text/plain; charset=utf-8" });
    }
    res.end("Bad gateway");
  });

  req.pipe(upstream);
}

async function prepareDatabase() {
  const databaseUrl = process.env.DATABASE_URL ?? "";
  if (databaseUrl.startsWith("file:")) {
    const filePath = databaseUrl.slice("file:".length);
    if (filePath.startsWith("/")) {
      const { mkdirSync } = await import("node:fs");
      mkdirSync(path.dirname(filePath), { recursive: true });
    }
  }

  await new Promise((resolve, reject) => {
    const child = spawn(
      "npx",
      ["prisma", "migrate", "deploy"],
      {
        cwd: path.join(root, "apps/api"),
        env: process.env,
        stdio: "inherit",
      }
    );
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`prisma migrate deploy exited with ${code}`));
    });
  });

  if (process.env.SEED_ON_BOOT === "true") {
    await new Promise((resolve, reject) => {
      const child = spawn("npm", ["run", "db:seed", "--workspace=@bettercabanatuan/api"], {
        cwd: root,
        env: process.env,
        stdio: "inherit",
      });
      child.on("exit", (code) => {
        if (code === 0) resolve();
        else reject(new Error(`db seed exited with ${code}`));
      });
    });
  }
}

await prepareDatabase();

run("node", ["--env-file-if-exists=apps/api/.env", "apps/api/dist/main.js"], {
  PORT: String(apiPort),
  HOST: "127.0.0.1",
  NODE_ENV: process.env.NODE_ENV ?? "production",
  TRUST_PROXY_HOPS: process.env.TRUST_PROXY_HOPS || "1",
});

run(
  "npx",
  ["react-router-serve", "./apps/web/build/server/index.js"],
  {
    PORT: String(webPort),
    HOST: "127.0.0.1",
    NODE_ENV: "production",
    API_BASE_URL:
      process.env.API_BASE_URL ?? `http://127.0.0.1:${apiPort}/api`,
  }
);

const server = http.createServer((req, res) => {
  const url = req.url ?? "/";
  if (url === "/api" || url.startsWith("/api/")) {
    proxy(req, res, apiPort);
    return;
  }
  proxy(req, res, webPort);
});

server.listen(publicPort, "0.0.0.0", () => {
  console.log(
    `BetterCabanatuan Events listening on http://0.0.0.0:${publicPort}`
  );
});
