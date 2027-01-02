import { Elysia } from "elysia";
import type { IncomingMessage, ServerResponse, RequestListener } from "node:http";
import { parse } from "node:querystring";
import proxyAddr from "proxy-addr";
import accepts from "accepts";
import vary from "vary";

export interface Request extends IncomingMessage {
  method: string;
  originalUrl: string;
  path: string;
  query: ReturnType<typeof parse>;
  params: Record<string, string>;
  body?: unknown;
  ip: string | undefined;
  protocol: string;
  header(name: string): string | undefined;
  acceptsEncodings(...values: (string | string[])[]): string | false;
}
export interface Response extends ServerResponse {
  locals: Record<string, unknown>;
  status(code: number): this;
  json(value: unknown): void;
  vary(field: string): void;
}
type Next = (error?: unknown) => void;
export type RequestHandler = (req: Request, res: Response, next: Next) => unknown;
export type ErrorHandler = (error: unknown, req: Request, res: Response, next: Next) => void;
type Register = (path: string | string[], ...handlers: RequestHandler[]) => void;
export interface HttpRouter extends RequestListener {
  use(handler: RequestHandler): void;
  get: Register;
  post: Register;
  delete: Register;
  all: Register;
  dispatch: RequestHandler;
  onError(handler: ErrorHandler): void;
  trustProxy(value: true | string[]): void;
}

// The Fetch request carries routing metadata only. Keep the original streams
// for SDK transports, file backpressure, peer identity and disconnect handling.
class DaemonRequest extends globalThis.Request {
  constructor(
    path: string,
    readonly incoming: Request,
    readonly outgoing: Response,
    readonly fallthrough: Next,
  ) {
    super("http://localhost" + path, {
      method: incoming.method === "HEAD" ? "GET" : incoming.method,
    });
  }
}

export function createHttpRouter(): HttpRouter {
  const app = new Elysia({ normalize: false });
  // Paths were historically case insensitive. Preserve the case of OAuth
  // browser keys and leave the original path untouched for file serving.
  const parameterPrefixes = new Set<string>();
  const middleware: RequestHandler[] = [];
  let trust = proxyAddr.compile([]);
  let onError: ErrorHandler = (error, _req, res) => {
    if (res.headersSent) {
      res.destroy();
      return;
    }
    const status = Number((error as { status?: number })?.status);
    res.status(status >= 400 && status < 600 ? status : 500).end();
  };
  function run(chain: RequestHandler[], req: Request, res: Response, fallthrough: Next) {
    let index = 0;
    const next: Next = async (error) => {
      if (error) {
        onError(error, req, res, fallthrough);
        return;
      }
      const handler = chain[index++];
      if (!handler) {
        fallthrough();
        return;
      }
      try {
        await handler(req, res, next);
      } catch (err) {
        next(err);
      }
    };
    return next();
  }

  function handle(chain: RequestHandler[]) {
    return ({
      request,
      params,
    }: {
      request: globalThis.Request;
      params?: Record<string, string>;
    }) => {
      if (!(request instanceof DaemonRequest)) throw new Error("Missing daemon HTTP streams");
      request.incoming.params = params ?? {};
      return run(chain, request.incoming, request.outgoing, request.fallthrough);
    };
  }

  // Unmatched requests still pass through the host checks, Web UI and any
  // tunnel fallback. Capture the middleware array by reference for this route.
  app.all("*", handle(middleware), { parse: "none" });
  function register(method: string): Register {
    return (paths, ...handlers) => {
      const handler = handle([...middleware, ...handlers]);
      for (const path of [paths].flat()) {
        const parameter = path.indexOf(":");
        if (parameter >= 0) parameterPrefixes.add(path.slice(0, parameter).toLowerCase());
        app.route(method, path, handler, { parse: "none" });
      }
    };
  }
  const dispatch: RequestHandler = async (req, res, fallthrough) => {
    let routePath = req.path.toLowerCase();
    for (const prefix of parameterPrefixes) {
      if (routePath.startsWith(prefix)) {
        routePath = prefix + req.path.slice(prefix.length);
        break;
      }
    }
    // Never let URL normalization turn a different raw path into a public route.
    if (!routePath.startsWith("/") || ["TRACE", "CONNECT", "TRACK"].includes(req.method)) {
      return run(middleware, req, res, fallthrough);
    }
    const request = new DaemonRequest(routePath, req, res, fallthrough);
    if (request.url !== "http://localhost" + routePath) {
      return run(middleware, req, res, fallthrough);
    }
    const result = await app.fetch(request);
    if (result.status >= 400) throw new Error("Elysia dispatch failed: " + result.status);
  };
  const listener: RequestListener = async (incoming, outgoing) => {
    const req = incoming as Request;
    const res = outgoing as Response;
    res.locals = Object.create(null);
    res.status = function (code) {
      this.statusCode = code;
      return this;
    };
    res.json = (value) => {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify(value));
    };
    res.vary = (field) => vary(res, field);
    const done: Next = (error) => {
      if (error) onError(error, req, res, () => {});
      else res.status(404).end();
    };
    try {
      req.originalUrl = req.url ?? "/";
      const split = req.originalUrl.indexOf("?");
      req.path = split < 0 ? req.originalUrl : req.originalUrl.slice(0, split);
      req.query = parse(split < 0 ? "" : req.originalUrl.slice(split + 1));
      req.params = {};
      req.header = (name) => {
        const value = req.headers[name.toLowerCase()];
        return Array.isArray(value) ? value[0] : value;
      };
      req.acceptsEncodings = (...values) => accepts(req).encodings(values.flat());
      const peer = req.socket.remoteAddress;
      // Only parse a proxy chain when the request contains forwarded addresses.
      req.ip = peer && req.headers["x-forwarded-for"] ? proxyAddr(req, trust) : peer;
      const forwardedProtocol = req.header("x-forwarded-proto");
      req.protocol =
        (forwardedProtocol && peer && trust(peer, 0) && forwardedProtocol.split(",")[0]?.trim()) ||
        ("encrypted" in req.socket && req.socket.encrypted ? "https" : "http");
      await dispatch(req, res, done);
    } catch (error) {
      done(error);
    }
  };
  return Object.assign(listener, {
    dispatch,
    use(handler: RequestHandler) {
      middleware.push(handler);
    },
    onError(handler: ErrorHandler) {
      onError = handler;
    },
    trustProxy(value: true | string[]) {
      trust = value === true ? () => true : proxyAddr.compile(value);
    },
    get: register("GET"),
    post: register("POST"),
    delete: register("DELETE"),
    all: register("ALL"),
  });
}
