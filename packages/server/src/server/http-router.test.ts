import { once } from "node:events";
import { createServer } from "node:http";
import { expect, test } from "vitest";
import { createHttpRouter, type RequestHandler } from "./http-router.js";

test("concurrent routes retain their own raw streams and case-sensitive keys", async () => {
  const router = createHttpRouter();
  const echo: RequestHandler = async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(Buffer.from(chunk));
    res.write(req.params.key + "/");
    res.end(Buffer.concat(chunks));
  };
  router.post("/pending/:key", (req, res, next) => echo(req, res, next));
  router.get("/failure", async () => {
    throw new Error("test failure");
  });
  const server = createServer(router);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Expected TCP");
    const url = "http://127.0.0.1:" + address.port;
    await Promise.all(
      Array.from({ length: 12 }, async (_, index) => {
        const body = '{"id":9007199254740993,"index":' + index + "}";
        const response = await fetch(url + "/PENDING/Key" + index, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body,
        });
        expect(await response.text()).toBe("Key" + index + "/" + body);
      }),
    );
    expect((await fetch(url + "/failure")).status).toBe(500);
    expect((await fetch(url + "/missing")).status).toBe(404);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test("middleware order and nested fallthrough survive method misses and query strings", async () => {
  const outer = createHttpRouter();
  const nested = createHttpRouter();
  outer.use((_req, res, next) => {
    res.setHeader("X-Outer", "first");
    next();
  });
  outer.get("/early", (_req, res) => res.end("early"));
  nested.all("/events", (req, res) => res.json({ method: req.method, query: req.query }));
  outer.use(nested.dispatch);
  outer.use((_req, res) => res.status(404).end("outer fallback"));
  const server = createServer(outer);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Expected TCP");
    const url = "http://127.0.0.1:" + address.port;
    const response = await fetch(url + "/events?tag=Ab&tag=Cd", { method: "DELETE" });
    expect(response.headers.get("x-outer")).toBe("first");
    expect(await response.json()).toEqual({ method: "DELETE", query: { tag: ["Ab", "Cd"] } });
    expect(await (await fetch(url + "/EARLY/")).text()).toBe("early");
    const miss = await fetch(url + "/early", { method: "POST" });
    expect(miss.status).toBe(404);
    expect(await miss.text()).toBe("outer fallback");
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test("proxy settings apply to forwarded requests on an existing listener", async () => {
  const router = createHttpRouter();
  router.get("/peer", (req, res) => res.json({ ip: req.ip, protocol: req.protocol }));
  const server = createServer(router);
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string") throw new Error("Expected TCP");
    const url = "http://127.0.0.1:" + address.port + "/peer";
    const headers = { "x-forwarded-for": "192.0.2.1", "x-forwarded-proto": "https, http" };
    const local = { ip: "127.0.0.1", protocol: "http" };
    expect(await (await fetch(url, { headers })).json()).toEqual(local);
    router.trustProxy(["loopback"]);
    expect(await (await fetch(url, { headers })).json()).toEqual({
      ip: "192.0.2.1",
      protocol: "https",
    });
    expect(await (await fetch(url)).json()).toEqual(local);
    router.trustProxy([]);
    expect(await (await fetch(url, { headers })).json()).toEqual(local);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
