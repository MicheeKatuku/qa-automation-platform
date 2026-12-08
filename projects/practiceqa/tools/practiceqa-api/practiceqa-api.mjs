#!/usr/bin/env node
/**
 * PracticeQAAutomation — Practice REST API
 *
 * A fake online shop API for practicing API testing. It runs on YOUR computer,
 * has no dependencies and needs Node.js 20 or newer.
 *
 *   node practiceqa-api.mjs              → http://localhost:4000
 *   node practiceqa-api.mjs --buggy      → the same API with 8 hidden bugs to find
 *   node practiceqa-api.mjs --help       → all options
 *
 * Guide, examples and the bug checklist: https://www.practiceqaautomation.com/api-practice
 *
 * All data is fictional and lives in memory only. POST /api/reset restores it.
 * The server listens on this computer only (127.0.0.1 / ::1), not on your network.
 *
 * What this file does NOT do: connect to the internet, read or write your files (it only
 * resolves its own path at start-up), run other programs, or read environment variables.
 * It uses only Node's built-in modules: node:http, node:url and node:fs (realpathSync).
 *
 * ────────────────────────────────────────────────────────────────────────────────
 * MIT License
 *
 * Copyright (c) 2026 Sk Amir Ullah (PracticeQAAutomation)
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */

export const VERSION = "1.0.1";

const CATEGORIES = ["electronics", "books", "home", "fashion", "sports"];
const SORTS = ["name", "-name", "price", "-price", "rating", "-rating"];
const MAX_BODY = 100_000;
const LOGIN_WINDOW_MS = 60_000;
const LOGIN_MAX_FAILURES = 5;

/** The 8 bugs switched on by --buggy. Hints are on the website; tests should pass in clean mode. */
export const BUGS = [
  { id: "B1", title: "Creating a product returns the wrong status code" },
  { id: "B2", title: "Invalid prices are accepted" },
  { id: "B3", title: "Paging repeats an item" },
  { id: "B4", title: "A list leaks sensitive data" },
  { id: "B5", title: "Customers can see other customers' orders" },
  { id: "B6", title: "Order totals are wrong" },
  { id: "B7", title: "Expired tokens still work" },
  { id: "B8", title: "Descending sort doesn't sort descending" },
];

// ─────────────────────────────── Seed data ───────────────────────────────

const T0 = "2026-09-01T10:00:00.000Z";

function seedUsers() {
  return [
    { id: 1, username: "admin", password: "Admin@123", name: "Asha Rao", email: "asha.admin@example.com", role: "admin" },
    { id: 2, username: "ravi", password: "Ravi@123", name: "Ravi Kumar", email: "ravi@example.com", role: "customer" },
    { id: 3, username: "meera", password: "Meera@123", name: "Meera Iyer", email: "meera@example.com", role: "customer" },
  ];
}

function seedProducts() {
  const rows = [
    ["EL-101", "Wireless Mouse", "electronics", 799, 42, 4.3],
    ["EL-102", "Mechanical Keyboard", "electronics", 3499, 0, 4.6],
    ["EL-103", "USB-C Hub", "electronics", 1299, 25, 4.1],
    ["EL-104", "Webcam HD", "electronics", 2199, 8, 3.9],
    ["EL-105", "Bluetooth Speaker", "electronics", 1899, 15, 4.4],
    ["EL-106", "Noise-cancelling Headphones", "electronics", 7999, 5, 4.7],
    ["BK-201", "Testing Computer Software", "books", 650, 30, 4.5],
    ["BK-202", "Clean Code", "books", 899, 12, 4.6],
    ["BK-203", "The Pragmatic Programmer", "books", 999, 0, 4.8],
    ["BK-204", "Lessons Learned in Software Testing", "books", 720, 9, 4.4],
    ["BK-205", "Explore It!", "books", 580, 18, 4.2],
    ["HM-301", "Laptop Stand", "home", 999, 40, 4.2],
    ["HM-302", "Desk Lamp", "home", 1499, 22, 4.0],
    ["HM-303", "Ergonomic Chair", "home", 12999, 3, 4.5],
    ["HM-304", "Coffee Mug", "home", 299, 100, 3.8],
    ["HM-305", "Cable Organiser", "home", 349, 60, 4.1],
    ["FS-401", "Cotton T-shirt", "fashion", 499, 75, 4.0],
    ["FS-402", "Running Shoes", "fashion", 3999, 14, 4.3],
    ["FS-403", "Denim Jacket", "fashion", 2799, 0, 4.4],
    ["FS-404", "Backpack", "fashion", 1599, 27, 4.6],
    ["SP-501", "Yoga Mat", "sports", 899, 33, 4.2],
    ["SP-502", "Cricket Bat", "sports", 2499, 11, 4.5],
    ["SP-503", "Football", "sports", 799, 20, 4.1],
    ["SP-504", "Water Bottle", "sports", 399, 90, 4.3],
  ];
  return rows.map(([sku, name, category, price, stock, rating], i) => ({ id: i + 1, sku, name, category, price, stock, rating, version: 1, createdAt: T0, updatedAt: T0 }));
}

function seedOrders(products) {
  const line = (productId, quantity) => {
    const p = products.find((x) => x.id === productId);
    return { productId, name: p.name, quantity, unitPrice: p.price, lineTotal: p.price * quantity };
  };
  const order = (id, userId, items, status) => ({ id, userId, items, total: items.reduce((n, it) => n + it.lineTotal, 0), status, createdAt: T0 });
  return [
    order(1, 2, [line(1, 2), line(7, 1)], "PLACED"),
    order(2, 3, [line(12, 1)], "SHIPPED"),
    order(3, 3, [line(24, 3)], "PLACED"),
  ];
}

// ─────────────────────────────── The API ───────────────────────────────

/**
 * Creates the API. `handle(req)` takes { method, path, query, headers, body } and returns
 * { status, headers, body } — the Node server below (or a browser service worker) does the I/O.
 */
export function createApi({ buggy = false, tokenTtlSeconds = 900, now = () => Date.now() } = {}) {
  let users, products, orders, tokens, idempotency, loginFailures, nextProductId, nextOrderId;
  const startedAt = now();

  function reset() {
    users = seedUsers();
    products = seedProducts();
    orders = seedOrders(products);
    tokens = new Map();
    idempotency = new Map();
    loginFailures = new Map();
    nextProductId = products.length + 1;
    nextOrderId = orders.length + 1;
  }
  reset();

  // ── helpers ──
  const json = (status, body, headers = {}) => ({ status, headers, body });
  const error = (status, code, message, details, headers = {}) => json(status, { error: { code, message, ...(details ? { details } : {}) } }, headers);
  const publicUser = (u) => ({ id: u.id, username: u.username, name: u.name, email: u.email, role: u.role });
  const publicProduct = ({ version, ...p }) => p; // eslint-disable-line no-unused-vars
  const etag = (p) => `"v${p.version}"`;
  const nowIso = () => new Date(now()).toISOString();
  const randomToken = () => {
    const bytes = new Uint8Array(24);
    globalThis.crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  };
  const isInt = (v) => Number.isInteger(v);

  function authenticate(headers) {
    const header = headers["authorization"] || "";
    const m = /^Bearer\s+(\S+)$/i.exec(header);
    if (!m) return { fail: error(401, "UNAUTHORIZED", "Send a token: Authorization: Bearer <token>", undefined, { "WWW-Authenticate": "Bearer" }) };
    const t = tokens.get(m[1]);
    if (!t) return { fail: error(401, "INVALID_TOKEN", "The token is not valid. Log in again.", undefined, { "WWW-Authenticate": 'Bearer error="invalid_token"' }) };
    if (t.expiresAt <= now() && !buggy /* B7 */) {
      tokens.delete(m[1]);
      return { fail: error(401, "TOKEN_EXPIRED", "The token has expired. Log in again.", undefined, { "WWW-Authenticate": 'Bearer error="invalid_token"' }) };
    }
    return { user: users.find((u) => u.id === t.userId) };
  }

  function parseBody(req) {
    if (req.body === undefined || req.body === "") return { value: undefined };
    const type = (req.headers["content-type"] || "").toLowerCase();
    if (!type.includes("application/json")) return { fail: error(415, "UNSUPPORTED_MEDIA_TYPE", "Send JSON with the header Content-Type: application/json") };
    try {
      return { value: JSON.parse(req.body) };
    } catch {
      return { fail: error(400, "INVALID_JSON", "The request body is not valid JSON.") };
    }
  }

  /** Validates product fields. `partial` = PATCH (only fields present are checked). */
  function validateProduct(input, { partial = false, selfId } = {}) {
    const details = [];
    if (typeof input !== "object" || input === null || Array.isArray(input)) return { details: [{ field: "body", message: "must be a JSON object" }] };
    const has = (k) => Object.prototype.hasOwnProperty.call(input, k);
    const need = (k) => !partial || has(k);
    const allowed = ["sku", "name", "category", "price", "stock", "rating"];
    for (const k of Object.keys(input)) if (!allowed.includes(k)) details.push({ field: k, message: "is not a known field" });
    if (need("sku") && (typeof input.sku !== "string" || !/^[A-Z]{2,5}-\d{3,6}$/.test(input.sku))) details.push({ field: "sku", message: "is required and must look like AB-123" });
    if (need("name") && (typeof input.name !== "string" || input.name.trim().length < 2 || input.name.length > 100)) details.push({ field: "name", message: "is required, 2–100 characters" });
    if (need("category") && !CATEGORIES.includes(input.category)) details.push({ field: "category", message: `must be one of: ${CATEGORIES.join(", ")}` });
    if (need("price")) {
      const ok = typeof input.price === "number" && Number.isFinite(input.price) && input.price <= 1_000_000 && Math.round(input.price * 100) === input.price * 100;
      const positive = typeof input.price === "number" && input.price > 0;
      if (!ok || (!positive && !buggy) /* B2 */) details.push({ field: "price", message: "is required: a number greater than 0 with at most 2 decimals" });
    }
    if (has("stock") && (!isInt(input.stock) || input.stock < 0)) details.push({ field: "stock", message: "must be a whole number ≥ 0" });
    if (has("rating") && (typeof input.rating !== "number" || input.rating < 0 || input.rating > 5)) details.push({ field: "rating", message: "must be a number from 0 to 5" });
    if (!details.length && has("sku") && products.some((p) => p.sku === input.sku && p.id !== selfId)) return { conflict: true };
    return { details };
  }

  function listProducts(q) {
    const details = [];
    const num = (k) => {
      if (!q.has(k)) return undefined;
      const v = Number(q.get(k));
      if (q.get(k) === "" || !Number.isFinite(v)) details.push({ field: k, message: "must be a number" });
      return v;
    };
    const page = q.has("page") ? Number(q.get("page")) : 1;
    const limit = q.has("limit") ? Number(q.get("limit")) : 10;
    if (!isInt(page) || page < 1) details.push({ field: "page", message: "must be a whole number ≥ 1" });
    if (!isInt(limit) || limit < 1 || limit > 100) details.push({ field: "limit", message: "must be a whole number from 1 to 100" });
    const minPrice = num("minPrice"), maxPrice = num("maxPrice");
    const category = q.get("category");
    if (category !== null && !CATEGORIES.includes(category)) details.push({ field: "category", message: `must be one of: ${CATEGORIES.join(", ")}` });
    const sort = q.get("sort") ?? "name";
    if (!SORTS.includes(sort)) details.push({ field: "sort", message: `must be one of: ${SORTS.join(", ")}` });
    const inStock = q.get("inStock");
    if (inStock !== null && inStock !== "true" && inStock !== "false") details.push({ field: "inStock", message: "must be true or false" });
    if (details.length) return error(400, "INVALID_QUERY", "Some query parameters are not valid.", details);

    const search = (q.get("search") || "").trim().toLowerCase();
    let rows = products.filter((p) =>
      (!search || p.name.toLowerCase().includes(search)) &&
      (!category || p.category === category) &&
      (minPrice === undefined || p.price >= minPrice) &&
      (maxPrice === undefined || p.price <= maxPrice) &&
      (inStock === null || (inStock === "true" ? p.stock > 0 : p.stock === 0)));
    const desc = sort.startsWith("-") && !buggy; // B8
    const key = sort.replace(/^-/, "");
    rows = [...rows].sort((a, b) => {
      const c = key === "name" ? a.name.localeCompare(b.name) : a[key] - b[key];
      return (desc ? -c : c) || a.id - b.id;
    });
    const total = rows.length;
    const offset = (page - 1) * limit - (buggy && page > 1 ? 1 : 0); // B3
    const data = rows.slice(offset, offset + limit).map(publicProduct);
    return json(200, { data, page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) }, { "X-Total-Count": String(total) });
  }

  function orderView(o) {
    return { ...o };
  }

  // ── routes ──
  const routes = [];
  const route = (method, pattern, fn) => {
    const keys = [];
    const re = new RegExp("^" + pattern.replace(/:(\w+)/g, (_, k) => (keys.push(k), "([^/]+)")) + "/?$");
    routes.push({ method, re, keys, fn });
  };

  route("GET", "/", () => json(200, { name: "PracticeQAAutomation Practice API", version: VERSION, mode: buggy ? "buggy" : "clean", docs: "/docs", openapi: "/openapi.json", guide: "https://www.practiceqaautomation.com/api-practice" }));
  route("GET", "/openapi.json", () => json(200, openApiSpec(buggy)));
  route("GET", "/docs", () => ({ status: 200, headers: { "Content-Type": "text/html; charset=utf-8" }, body: SWAGGER_HTML }));
  route("GET", "/api/health", () => json(200, { status: "ok", version: VERSION, mode: buggy ? "buggy" : "clean", uptimeSeconds: Math.floor((now() - startedAt) / 1000) }));
  route("POST", "/api/reset", () => { reset(); return json(200, { message: "All data restored to the starting state. Log in again." }); });

  route("POST", "/api/auth/login", (req) => {
    const b = parseBody(req);
    if (b.fail) return b.fail;
    const { username, password } = b.value ?? {};
    if (typeof username !== "string" || typeof password !== "string" || !username || !password)
      return error(400, "VALIDATION_FAILED", "username and password are required.", [{ field: "username/password", message: "both are required strings" }]);
    const key = username.toLowerCase();
    const f = loginFailures.get(key);
    if (f && f.count >= LOGIN_MAX_FAILURES && now() - f.first < LOGIN_WINDOW_MS) {
      const retry = Math.ceil((LOGIN_WINDOW_MS - (now() - f.first)) / 1000);
      return error(429, "TOO_MANY_ATTEMPTS", `Too many failed logins for this user. Try again in ${retry} seconds.`, undefined, { "Retry-After": String(retry) });
    }
    const user = users.find((u) => u.username === key && u.password === password);
    if (!user) {
      const cur = f && now() - f.first < LOGIN_WINDOW_MS ? f : { count: 0, first: now() };
      loginFailures.set(key, { ...cur, count: cur.count + 1 });
      return error(401, "INVALID_CREDENTIALS", "Username or password is wrong.");
    }
    loginFailures.delete(key);
    const token = randomToken();
    tokens.set(token, { userId: user.id, expiresAt: now() + tokenTtlSeconds * 1000 });
    return json(200, { token, tokenType: "Bearer", expiresIn: tokenTtlSeconds, user: publicUser(user) });
  });
  route("GET", "/api/auth/me", (req) => {
    const a = authenticate(req.headers);
    return a.fail ?? json(200, publicUser(a.user));
  });
  route("POST", "/api/auth/logout", (req) => {
    const a = authenticate(req.headers);
    if (a.fail) return a.fail;
    tokens.delete(/^Bearer\s+(\S+)$/i.exec(req.headers["authorization"])[1]);
    return { status: 204, headers: {} };
  });

  route("GET", "/api/products", (req) => listProducts(req.query));
  route("GET", "/api/products/:id", (req, { id }) => {
    const p = products.find((x) => String(x.id) === id);
    if (!p) return error(404, "PRODUCT_NOT_FOUND", `No product with id ${id}.`);
    if (req.headers["if-none-match"] === etag(p)) return { status: 304, headers: { ETag: etag(p) } };
    return json(200, publicProduct(p), { ETag: etag(p) });
  });
  const adminOnly = (req) => {
    const a = authenticate(req.headers);
    if (a.fail) return a;
    if (a.user.role !== "admin") return { fail: error(403, "FORBIDDEN", "Only an admin can do this.") };
    return a;
  };
  route("POST", "/api/products", (req) => {
    const a = adminOnly(req);
    if (a.fail) return a.fail;
    const b = parseBody(req);
    if (b.fail) return b.fail;
    const v = validateProduct(b.value);
    if (v.conflict) return error(409, "DUPLICATE_SKU", `A product with sku ${b.value.sku} already exists.`);
    if (v.details.length) return error(422, "VALIDATION_FAILED", "Some fields are not valid.", v.details);
    const p = { id: nextProductId++, sku: b.value.sku, name: b.value.name.trim(), category: b.value.category, price: b.value.price, stock: b.value.stock ?? 0, rating: b.value.rating ?? 0, version: 1, createdAt: nowIso(), updatedAt: nowIso() };
    products.push(p);
    if (buggy) return json(200, publicProduct(p)); // B1
    return json(201, publicProduct(p), { Location: `/api/products/${p.id}`, ETag: etag(p) });
  });
  const writeProduct = (partial) => (req, { id }) => {
    const a = adminOnly(req);
    if (a.fail) return a.fail;
    const p = products.find((x) => String(x.id) === id);
    if (!p) return error(404, "PRODUCT_NOT_FOUND", `No product with id ${id}.`);
    if (req.headers["if-match"] && req.headers["if-match"] !== etag(p)) return error(412, "PRECONDITION_FAILED", "The product changed since you read it (ETag mismatch). GET it again.", undefined, { ETag: etag(p) });
    const b = parseBody(req);
    if (b.fail) return b.fail;
    const v = validateProduct(b.value, { partial, selfId: p.id });
    if (v.conflict) return error(409, "DUPLICATE_SKU", `A product with sku ${b.value.sku} already exists.`);
    if (v.details.length) return error(422, "VALIDATION_FAILED", "Some fields are not valid.", v.details);
    const next = partial ? { ...p, ...b.value } : { ...p, stock: 0, rating: 0, ...b.value };
    Object.assign(p, next, { name: String(next.name).trim(), version: p.version + 1, updatedAt: nowIso() });
    return json(200, publicProduct(p), { ETag: etag(p) });
  };
  route("PUT", "/api/products/:id", writeProduct(false));
  route("PATCH", "/api/products/:id", writeProduct(true));
  route("DELETE", "/api/products/:id", (req, { id }) => {
    const a = adminOnly(req);
    if (a.fail) return a.fail;
    const i = products.findIndex((x) => String(x.id) === id);
    if (i < 0) return error(404, "PRODUCT_NOT_FOUND", `No product with id ${id}.`);
    if (req.headers["if-match"] && req.headers["if-match"] !== etag(products[i])) return error(412, "PRECONDITION_FAILED", "The product changed since you read it (ETag mismatch). GET it again.", undefined, { ETag: etag(products[i]) });
    products.splice(i, 1);
    return { status: 204, headers: {} };
  });

  route("GET", "/api/orders", (req) => {
    const a = authenticate(req.headers);
    if (a.fail) return a.fail;
    const status = req.query.get("status");
    if (status !== null && !["PLACED", "SHIPPED", "CANCELLED"].includes(status)) return error(400, "INVALID_QUERY", "Some query parameters are not valid.", [{ field: "status", message: "must be PLACED, SHIPPED or CANCELLED" }]);
    const rows = orders.filter((o) => (a.user.role === "admin" || o.userId === a.user.id) && (!status || o.status === status));
    return json(200, { data: rows.map(orderView), total: rows.length });
  });
  route("GET", "/api/orders/:id", (req, { id }) => {
    const a = authenticate(req.headers);
    if (a.fail) return a.fail;
    const o = orders.find((x) => String(x.id) === id);
    if (!o) return error(404, "ORDER_NOT_FOUND", `No order with id ${id}.`);
    if (a.user.role !== "admin" && o.userId !== a.user.id && !buggy /* B5 */) return error(403, "FORBIDDEN", "This order belongs to another customer.");
    return json(200, orderView(o));
  });
  route("POST", "/api/orders", (req) => {
    const a = authenticate(req.headers);
    if (a.fail) return a.fail;
    const key = req.headers["idempotency-key"];
    if (key !== undefined && (typeof key !== "string" || key.length < 8 || key.length > 64)) return error(400, "INVALID_IDEMPOTENCY_KEY", "Idempotency-Key must be 8–64 characters.");
    const idemKey = key ? `${a.user.id}:${key}` : undefined;
    if (idemKey && idempotency.has(idemKey)) {
      const saved = idempotency.get(idemKey);
      return { ...saved, headers: { ...saved.headers, "Idempotent-Replayed": "true" } };
    }
    const b = parseBody(req);
    if (b.fail) return b.fail;
    const items = b.value?.items;
    const details = [];
    if (!Array.isArray(items) || items.length === 0 || items.length > 20) details.push({ field: "items", message: "must be a list of 1–20 items" });
    else items.forEach((it, i) => {
      if (!isInt(it?.productId) || !products.some((p) => p.id === it.productId)) details.push({ field: `items[${i}].productId`, message: "must be the id of an existing product" });
      if (!isInt(it?.quantity) || it.quantity < 1 || it.quantity > 10) details.push({ field: `items[${i}].quantity`, message: "must be a whole number from 1 to 10" });
    });
    if (details.length) return error(422, "VALIDATION_FAILED", "Some fields are not valid.", details);
    const need = new Map();
    for (const it of items) need.set(it.productId, (need.get(it.productId) ?? 0) + it.quantity);
    for (const [pid, qty] of need) {
      const p = products.find((x) => x.id === pid);
      if (p.stock < qty) return error(409, "OUT_OF_STOCK", `Only ${p.stock} left of ${p.name}.`, [{ field: "items", message: `productId ${pid}: requested ${qty}, available ${p.stock}` }]);
    }
    const lines = items.map((it) => {
      const p = products.find((x) => x.id === it.productId);
      return { productId: p.id, name: p.name, quantity: it.quantity, unitPrice: p.price, lineTotal: p.price * it.quantity };
    });
    for (const [pid, qty] of need) products.find((x) => x.id === pid).stock -= qty;
    const total = lines.reduce((n, l) => n + (buggy ? l.unitPrice /* B6 */ : l.lineTotal), 0);
    const o = { id: nextOrderId++, userId: a.user.id, items: lines, total, status: "PLACED", createdAt: nowIso() };
    orders.push(o);
    const res = json(201, orderView(o), { Location: `/api/orders/${o.id}` });
    if (idemKey) idempotency.set(idemKey, res);
    return res;
  });
  route("POST", "/api/orders/:id/cancel", (req, { id }) => {
    const a = authenticate(req.headers);
    if (a.fail) return a.fail;
    const o = orders.find((x) => String(x.id) === id);
    if (!o) return error(404, "ORDER_NOT_FOUND", `No order with id ${id}.`);
    if (a.user.role !== "admin" && o.userId !== a.user.id) return error(403, "FORBIDDEN", "This order belongs to another customer.");
    if (o.status !== "PLACED") return error(409, "INVALID_STATE", `Only PLACED orders can be cancelled; this one is ${o.status}.`);
    o.status = "CANCELLED";
    for (const l of o.items) { const p = products.find((x) => x.id === l.productId); if (p) p.stock += l.quantity; }
    return json(200, orderView(o));
  });

  route("GET", "/api/users", (req) => {
    const a = adminOnly(req);
    if (a.fail) return a.fail;
    return json(200, { data: users.map((u) => (buggy ? { ...u } /* B4 */ : publicUser(u))), total: users.length });
  });

  const CORS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Expose-Headers": "Location, ETag, X-Request-Id, X-Total-Count, Retry-After, Idempotent-Replayed, WWW-Authenticate",
  };

  /** Handles one request. */
  async function handle(req) {
    const method = (req.method || "GET").toUpperCase();
    const headers = Object.fromEntries(Object.entries(req.headers || {}).map(([k, v]) => [k.toLowerCase(), Array.isArray(v) ? v.join(", ") : v]));
    const query = req.query instanceof URLSearchParams ? req.query : new URLSearchParams(req.query || "");
    const requestId = globalThis.crypto.randomUUID();
    const finish = (res) => {
      const out = { status: res.status, headers: { ...CORS, "X-Request-Id": requestId, ...res.headers }, body: res.body };
      if (out.body !== undefined && typeof out.body !== "string") out.headers["Content-Type"] = "application/json; charset=utf-8";
      return out;
    };

    if (method === "OPTIONS") {
      return finish({ status: 204, headers: {
        "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Authorization, Content-Type, Idempotency-Key, If-Match, If-None-Match, X-Delay",
        "Access-Control-Allow-Private-Network": "true",
        "Access-Control-Max-Age": "600",
      } });
    }
    if (req.tooLarge) return finish(error(413, "PAYLOAD_TOO_LARGE", `The body is larger than ${MAX_BODY} bytes.`));

    // X-Delay: slow this response down (0–10000 ms) to practice timeouts and waits.
    if (headers["x-delay"] !== undefined) {
      const ms = Number(headers["x-delay"]);
      if (!Number.isInteger(ms) || ms < 0 || ms > 10_000) return finish(error(400, "INVALID_DELAY", "X-Delay must be a whole number of milliseconds from 0 to 10000."));
      await new Promise((r) => setTimeout(r, ms));
    }

    const path = req.path || "/";
    const matching = routes.filter((r) => r.re.test(path));
    if (!matching.length) return finish(error(404, "NOT_FOUND", `No endpoint ${method} ${path}. See /docs.`));
    const r = matching.find((x) => x.method === method || (method === "HEAD" && x.method === "GET"));
    if (!r) return finish(error(405, "METHOD_NOT_ALLOWED", `${method} is not allowed on ${path}.`, undefined, { Allow: [...new Set(matching.map((x) => x.method))].join(", ") }));
    const m = r.re.exec(path);
    try {
      const params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])]));
      const res = await r.fn({ method, path, query, headers, body: req.body }, params);
      const out = finish(res);
      if (method === "HEAD") out.body = undefined;
      return out;
    } catch (e) {
      return finish(error(500, "INTERNAL_ERROR", "Something went wrong in the practice server.", [{ field: "server", message: String(e && e.message) }]));
    }
  }

  return { handle, reset };
}

// ─────────────────────────────── OpenAPI ───────────────────────────────

function openApiSpec(buggy) {
  const ref = (n) => ({ $ref: `#/components/schemas/${n}` });
  const err = (description) => ({ description, content: { "application/json": { schema: ref("Error") } } });
  const ok = (description, schema, headers) => ({ description, ...(headers ? { headers } : {}), content: { "application/json": { schema } } });
  const body = (schema) => ({ required: true, content: { "application/json": { schema } } });
  const idParam = { name: "id", in: "path", required: true, schema: { type: "integer" } };
  const auth = [{ bearerAuth: [] }];
  const delay = { name: "X-Delay", in: "header", required: false, description: "Slow the response down by this many milliseconds (0–10000).", schema: { type: "integer", minimum: 0, maximum: 10000 } };
  return {
    openapi: "3.0.3",
    info: {
      title: "PracticeQAAutomation Practice API",
      version: VERSION,
      description: `A fake shop API for practicing API testing. Mode: ${buggy ? "BUGGY — 8 hidden bugs are switched on" : "clean"}. All data is fictional and in memory; POST /api/reset restores it. Every endpoint also accepts an optional X-Delay header.\n\nTest accounts: admin / Admin@123 (admin), ravi / Ravi@123 and meera / Meera@123 (customers).`,
    },
    servers: [{ url: "http://localhost:4000", description: "Your computer (change the port if you used --port)" }],
    tags: [{ name: "Auth" }, { name: "Products" }, { name: "Orders" }, { name: "Users" }, { name: "Utility" }],
    components: {
      securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", description: "Get a token from POST /api/auth/login" } },
      schemas: {
        Error: { type: "object", required: ["error"], properties: { error: { type: "object", required: ["code", "message"], properties: { code: { type: "string", example: "VALIDATION_FAILED" }, message: { type: "string" }, details: { type: "array", items: { type: "object", properties: { field: { type: "string" }, message: { type: "string" } } } } } } } },
        User: { type: "object", required: ["id", "username", "name", "email", "role"], additionalProperties: false, properties: { id: { type: "integer" }, username: { type: "string" }, name: { type: "string" }, email: { type: "string", format: "email" }, role: { type: "string", enum: ["admin", "customer"] } } },
        LoginRequest: { type: "object", required: ["username", "password"], properties: { username: { type: "string", example: "ravi" }, password: { type: "string", example: "Ravi@123" } } },
        LoginResponse: { type: "object", required: ["token", "tokenType", "expiresIn", "user"], properties: { token: { type: "string" }, tokenType: { type: "string", example: "Bearer" }, expiresIn: { type: "integer", description: "Seconds until the token expires" }, user: ref("User") } },
        Product: { type: "object", required: ["id", "sku", "name", "category", "price", "stock", "rating", "createdAt", "updatedAt"], additionalProperties: false, properties: { id: { type: "integer" }, sku: { type: "string", pattern: "^[A-Z]{2,5}-\\d{3,6}$", example: "EL-101" }, name: { type: "string" }, category: { type: "string", enum: CATEGORIES }, price: { type: "number", exclusiveMinimum: true, minimum: 0, description: "Price in rupees" }, stock: { type: "integer", minimum: 0 }, rating: { type: "number", minimum: 0, maximum: 5 }, createdAt: { type: "string", format: "date-time" }, updatedAt: { type: "string", format: "date-time" } } },
        ProductInput: { type: "object", required: ["sku", "name", "category", "price"], additionalProperties: false, properties: { sku: { type: "string", pattern: "^[A-Z]{2,5}-\\d{3,6}$", example: "EL-150" }, name: { type: "string", minLength: 2, maxLength: 100, example: "Smart Watch" }, category: { type: "string", enum: CATEGORIES, example: "electronics" }, price: { type: "number", exclusiveMinimum: true, minimum: 0, maximum: 1000000, example: 4999 }, stock: { type: "integer", minimum: 0, example: 10 }, rating: { type: "number", minimum: 0, maximum: 5 } } },
        ProductPage: { type: "object", required: ["data", "page", "limit", "total", "totalPages"], properties: { data: { type: "array", items: ref("Product") }, page: { type: "integer" }, limit: { type: "integer" }, total: { type: "integer" }, totalPages: { type: "integer" } } },
        OrderItem: { type: "object", required: ["productId", "name", "quantity", "unitPrice", "lineTotal"], properties: { productId: { type: "integer" }, name: { type: "string" }, quantity: { type: "integer" }, unitPrice: { type: "number" }, lineTotal: { type: "number" } } },
        Order: { type: "object", required: ["id", "userId", "items", "total", "status", "createdAt"], properties: { id: { type: "integer" }, userId: { type: "integer" }, items: { type: "array", items: ref("OrderItem") }, total: { type: "number", description: "Sum of quantity × unitPrice" }, status: { type: "string", enum: ["PLACED", "SHIPPED", "CANCELLED"] }, createdAt: { type: "string", format: "date-time" } } },
        OrderInput: { type: "object", required: ["items"], properties: { items: { type: "array", minItems: 1, maxItems: 20, items: { type: "object", required: ["productId", "quantity"], properties: { productId: { type: "integer", example: 1 }, quantity: { type: "integer", minimum: 1, maximum: 10, example: 2 } } } } } },
      },
    },
    paths: {
      "/api/health": { get: { tags: ["Utility"], summary: "Is the server running? Shows clean or buggy mode.", parameters: [delay], responses: { 200: ok("Running", { type: "object", properties: { status: { type: "string" }, version: { type: "string" }, mode: { type: "string", enum: ["clean", "buggy"] }, uptimeSeconds: { type: "integer" } } }) } } },
      "/api/reset": { post: { tags: ["Utility"], summary: "Restore all data to the starting state (also logs everyone out)", responses: { 200: ok("Restored", { type: "object", properties: { message: { type: "string" } } }) } } },
      "/api/auth/login": { post: { tags: ["Auth"], summary: "Log in and get a Bearer token", description: "5 wrong passwords for the same user within 60 seconds → 429 with Retry-After.", requestBody: body(ref("LoginRequest")), responses: { 200: ok("Logged in", ref("LoginResponse")), 400: err("Missing username or password, or invalid JSON"), 401: err("Wrong username or password"), 415: err("Body is not JSON"), 429: err("Too many failed attempts") } } },
      "/api/auth/me": { get: { tags: ["Auth"], summary: "The logged-in user", security: auth, responses: { 200: ok("You", ref("User")), 401: err("Missing, invalid or expired token") } } },
      "/api/auth/logout": { post: { tags: ["Auth"], summary: "Invalidate the token", security: auth, responses: { 204: { description: "Logged out" }, 401: err("Missing, invalid or expired token") } } },
      "/api/products": {
        get: { tags: ["Products"], summary: "Search, filter, sort and page through products (no login needed)", parameters: [
          { name: "search", in: "query", schema: { type: "string" }, description: "Part of the name, any case" },
          { name: "category", in: "query", schema: { type: "string", enum: CATEGORIES } },
          { name: "minPrice", in: "query", schema: { type: "number" } },
          { name: "maxPrice", in: "query", schema: { type: "number" } },
          { name: "inStock", in: "query", schema: { type: "boolean" } },
          { name: "sort", in: "query", schema: { type: "string", enum: SORTS, default: "name" }, description: "A leading minus sorts descending" },
          { name: "page", in: "query", schema: { type: "integer", minimum: 1, default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", minimum: 1, maximum: 100, default: 10 } },
          delay,
        ], responses: { 200: ok("A page of products", ref("ProductPage"), { "X-Total-Count": { schema: { type: "integer" } } }), 400: err("Invalid query parameter") } },
        post: { tags: ["Products"], summary: "Create a product (admin)", security: auth, requestBody: body(ref("ProductInput")), responses: { 201: ok("Created", ref("Product"), { Location: { schema: { type: "string" } }, ETag: { schema: { type: "string" } } }), 401: err("Not logged in"), 403: err("Not an admin"), 409: err("SKU already exists"), 415: err("Body is not JSON"), 422: err("Validation failed") } },
      },
      "/api/products/{id}": {
        get: { tags: ["Products"], summary: "One product. Returns an ETag; send If-None-Match to get 304.", parameters: [idParam], responses: { 200: ok("The product", ref("Product"), { ETag: { schema: { type: "string" } } }), 304: { description: "Not modified" }, 404: err("No such product") } },
        put: { tags: ["Products"], summary: "Replace a product (admin). Optional If-Match for safe concurrent edits.", security: auth, parameters: [idParam, { name: "If-Match", in: "header", schema: { type: "string" } }], requestBody: body(ref("ProductInput")), responses: { 200: ok("Updated", ref("Product")), 401: err("Not logged in"), 403: err("Not an admin"), 404: err("No such product"), 409: err("SKU already exists"), 412: err("ETag mismatch"), 422: err("Validation failed") } },
        patch: { tags: ["Products"], summary: "Change some fields (admin)", security: auth, parameters: [idParam, { name: "If-Match", in: "header", schema: { type: "string" } }], requestBody: { required: true, content: { "application/json": { schema: { type: "object", additionalProperties: false, properties: ref("ProductInput").properties } } } }, responses: { 200: ok("Updated", ref("Product")), 401: err("Not logged in"), 403: err("Not an admin"), 404: err("No such product"), 412: err("ETag mismatch"), 422: err("Validation failed") } },
        delete: { tags: ["Products"], summary: "Delete a product (admin)", security: auth, parameters: [idParam, { name: "If-Match", in: "header", schema: { type: "string" } }], responses: { 204: { description: "Deleted" }, 401: err("Not logged in"), 403: err("Not an admin"), 404: err("No such product"), 412: err("ETag mismatch") } },
      },
      "/api/orders": {
        get: { tags: ["Orders"], summary: "Your orders (admins see all)", security: auth, parameters: [{ name: "status", in: "query", schema: { type: "string", enum: ["PLACED", "SHIPPED", "CANCELLED"] } }], responses: { 200: ok("Orders", { type: "object", properties: { data: { type: "array", items: ref("Order") }, total: { type: "integer" } } }), 400: err("Invalid status"), 401: err("Not logged in") } },
        post: { tags: ["Orders"], summary: "Place an order. Send an Idempotency-Key to make retries safe.", security: auth, parameters: [{ name: "Idempotency-Key", in: "header", schema: { type: "string", minLength: 8, maxLength: 64 } }], requestBody: body(ref("OrderInput")), responses: { 201: ok("Placed (a replay with the same Idempotency-Key returns the same order and Idempotent-Replayed: true)", ref("Order"), { Location: { schema: { type: "string" } } }), 400: err("Bad Idempotency-Key or invalid JSON"), 401: err("Not logged in"), 409: err("Out of stock"), 422: err("Validation failed") } },
      },
      "/api/orders/{id}": { get: { tags: ["Orders"], summary: "One order (only your own, unless you're an admin)", security: auth, parameters: [idParam], responses: { 200: ok("The order", ref("Order")), 401: err("Not logged in"), 403: err("Another customer's order"), 404: err("No such order") } } },
      "/api/orders/{id}/cancel": { post: { tags: ["Orders"], summary: "Cancel a PLACED order (stock goes back)", security: auth, parameters: [idParam], responses: { 200: ok("Cancelled", ref("Order")), 401: err("Not logged in"), 403: err("Another customer's order"), 404: err("No such order"), 409: err("Not in PLACED state") } } },
      "/api/users": { get: { tags: ["Users"], summary: "All users (admin)", security: auth, responses: { 200: ok("Users", { type: "object", properties: { data: { type: "array", items: ref("User") }, total: { type: "integer" } } }), 401: err("Not logged in"), 403: err("Not an admin") } } },
    },
  };
}

const SWAGGER_HTML = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Practice API — Swagger UI</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui.css">
<style>body{margin:0}.topbar{display:none}</style></head>
<body><div id="swagger-ui"></div>
<script src="https://cdn.jsdelivr.net/npm/swagger-ui-dist@5/swagger-ui-bundle.js"></script>
<script>window.ui = SwaggerUIBundle({ url: "/openapi.json", dom_id: "#swagger-ui", persistAuthorization: true, tryItOutEnabled: true });</script>
</body></html>`;

// ─────────────────────────────── Node server ───────────────────────────────

const HELP = `PracticeQAAutomation Practice API v${VERSION}

Usage: node practiceqa-api.mjs [options]

  --port=4000         Port to listen on (default 4000)
  --buggy             Switch on the 8 hidden bugs
  --token-ttl=900     Token lifetime in seconds (use a small value to practice expiry)
  --quiet             Don't log each request
  --help, --version

Guide: https://www.practiceqaautomation.com/api-practice`;

async function main(argv) {
  const flag = (name) => argv.includes(`--${name}`);
  const value = (name, fallback) => {
    const hit = argv.find((a) => a.startsWith(`--${name}=`));
    return hit ? hit.slice(name.length + 3) : fallback;
  };
  if (flag("help")) return console.log(HELP);
  if (flag("version")) return console.log(VERSION);
  const unknown = argv.filter((a) => !/^--(port|token-ttl)=/.test(a) && !["--buggy", "--quiet"].includes(a));
  if (unknown.length) { console.error(`Unknown option: ${unknown.join(" ")}\n\n${HELP}`); process.exitCode = 1; return; }
  const port = Number(value("port", "4000"));
  const ttl = Number(value("token-ttl", "900"));
  if (!Number.isInteger(port) || port < 1 || port > 65535) { console.error("--port must be 1–65535"); process.exitCode = 1; return; }
  if (!Number.isInteger(ttl) || ttl < 1) { console.error("--token-ttl must be a whole number of seconds ≥ 1"); process.exitCode = 1; return; }
  const buggy = flag("buggy"), quiet = flag("quiet");

  const { createServer } = await import("node:http");
  const api = createApi({ buggy, tokenTtlSeconds: ttl });

  const onRequest = async (req, res) => {
    const started = Date.now();
    const chunks = [];
    let size = 0, tooLarge = false;
    for await (const c of req) { size += c.length; if (size > MAX_BODY) tooLarge = true; else chunks.push(c); }
    const url = new URL(req.url || "/", "http://localhost");
    const out = await api.handle({ method: req.method, path: url.pathname, query: url.searchParams, headers: req.headers, body: Buffer.concat(chunks).toString("utf8"), tooLarge });
    const payload = out.body === undefined ? undefined : typeof out.body === "string" ? out.body : JSON.stringify(out.body, null, 2);
    res.writeHead(out.status, out.headers);
    res.end(payload);
    if (!quiet) console.log(`${new Date().toISOString().slice(11, 19)}  ${req.method.padEnd(6)} ${url.pathname}${url.search}  → ${out.status}  ${Date.now() - started}ms`);
  };

  // Listen on this computer only — IPv4 and IPv6 loopback, so "localhost" works either way.
  const servers = [];
  const listen = (host) => new Promise((resolve, reject) => {
    const s = createServer(onRequest);
    s.once("error", reject);
    s.listen(port, host, () => { servers.push(s); resolve(); });
  });
  try {
    await listen("127.0.0.1");
  } catch (e) {
    console.error(e && e.code === "EADDRINUSE" ? `Port ${port} is already in use. Try: node practiceqa-api.mjs --port=4001` : e);
    process.exitCode = 1;
    return;
  }
  await listen("::1").catch(() => {}); // no IPv6 loopback on this machine — fine

  console.log(`
  PracticeQAAutomation Practice API v${VERSION}  ${buggy ? "· BUGGY MODE (8 hidden bugs)" : "· clean mode"}

  API        http://localhost:${port}/api
  Swagger    http://localhost:${port}/docs
  OpenAPI    http://localhost:${port}/openapi.json

  Accounts   admin / Admin@123 (admin) · ravi / Ravi@123 · meera / Meera@123
  Reset      POST http://localhost:${port}/api/reset
  Stop       Ctrl+C
`);
  const stop = () => { for (const s of servers) s.close(); process.exit(0); };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}

// Start the server only when this file is run directly with Node (not when imported).
if (typeof process !== "undefined" && process.versions && process.versions.node && process.argv[1]) {
  const { fileURLToPath } = await import("node:url");
  const { realpathSync } = await import("node:fs");
  const real = (p) => { try { return realpathSync(p); } catch { return p; } };
  if (real(fileURLToPath(import.meta.url)) === real(process.argv[1])) await main(process.argv.slice(2));
}
