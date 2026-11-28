/**
 * Jothi Enterprises API — Cloudflare Worker + D1.
 * Zero-cost rewrite of the Spring Boot backend. No Firebase Admin SDK, no local machine.
 */

interface D1Result<T = Record<string, unknown>> { results: T[]; success: boolean }
interface D1Database {
  prepare(query: string): {
    bind(...values: unknown[]): {
      all(): Promise<D1Result>;
      first<T = Record<string, unknown>>(): Promise<T | null>;
      run(): Promise<{ success: boolean; meta: { last_row_id?: number } }>;
    };
    all(): Promise<D1Result>;
    first<T = Record<string, unknown>>(): Promise<T | null>;
    run(): Promise<{ success: boolean; meta: { last_row_id?: number } }>;
  };
  batch(statements: unknown[]): Promise<unknown[]>;
}
interface Env {
  DB: D1Database;
  GOOGLE_CLIENT_ID: string;
  JWT_SECRET: string;
  ADMIN_EMAIL: string;
  ALLOWED_ORIGINS: string;
}
interface User {
  id: number;
  email: string;
  full_name: string;
  phone: string | null;
  roles: string[];
  firebase_uid: string | null;
}
interface ApiError extends Error { status: number }

const fail = (message: string, status = 400): ApiError => Object.assign(new Error(message), { status });
const num = (v: unknown): number => Number(v ?? 0);
const str = (v: unknown): string => v == null ? '' : String(v);
const b64url = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromB64url = (s: string): Uint8Array => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const enc = new TextEncoder();

async function signJwt(payload: Record<string, unknown>, secret: string): Promise<string> {
  const header = b64url(enc.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const body = b64url(enc.encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(`${header}.${body}`));
  return `${header}.${body}.${b64url(new Uint8Array(sig))}`;
}

async function verifyJwt(token: string, secret: string): Promise<Record<string, unknown> | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('HMAC', key, fromB64url(parts[2]) as unknown as BufferSource, enc.encode(`${parts[0]}.${parts[1]}`));
  if (!ok) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(fromB64url(parts[1]))) as Record<string, unknown>;
    if (num(payload.exp) * 1000 < Date.now()) return null;
    return payload;
  } catch { return null; }
}

async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(token));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

let requestHeaders = new Headers();

function ok(data: unknown, message = 'OK', status = 200): Response {
  const headers = new Headers({ 'Content-Type': 'application/json' });
  requestHeaders.forEach((value, key) => headers.set(key, value));
  return new Response(JSON.stringify({ success: true, message, data, errors: {}, timestamp: new Date().toISOString() }),
    { status, headers });
}

function cors(request: Request, env: Env): Headers {
  const headers = new Headers();
  const origin = request.headers.get('Origin') || '';
  if (env.ALLOWED_ORIGINS.split(',').map((o) => o.trim()).includes(origin)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Access-Control-Allow-Credentials', 'true');
  }
  headers.set('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  return headers;
}

async function userByEmail(env: Env, email: string): Promise<User | null> {
  const row = await env.DB.prepare(
    `SELECT u.*, GROUP_CONCAT(r.name) AS role_names FROM users u
     LEFT JOIN user_roles ur ON ur.user_id=u.id LEFT JOIN roles r ON r.id=ur.role_id
     WHERE lower(u.email)=lower(?) GROUP BY u.id`).bind(email).first<Record<string, unknown>>();
  if (!row) return null;
  return {
    id: num(row.id), email: str(row.email), full_name: str(row.full_name), phone: row.phone ? str(row.phone) : null,
    firebase_uid: row.firebase_uid ? str(row.firebase_uid) : null,
    roles: row.role_names ? str(row.role_names).split(',').filter(Boolean) : [],
  };
}

async function requireUser(request: Request, env: Env): Promise<User> {
  const header = request.headers.get('Authorization') || '';
  const payload = header.startsWith('Bearer ') ? await verifyJwt(header.slice(7), env.JWT_SECRET) : null;
  if (!payload) throw fail('Unauthorized', 401);
  const user = await userByEmail(env, str(payload.sub));
  if (!user || !user.roles.length) throw fail('Unauthorized', 401);
  return user;
}

async function requireAdmin(request: Request, env: Env): Promise<User> {
  const user = await requireUser(request, env);
  if (!user.roles.some((r) => r === 'ROLE_ADMIN' || r === 'ROLE_SUPER_ADMIN')) throw fail('Forbidden', 403);
  return user;
}

async function issueSession(env: Env, user: User): Promise<Record<string, unknown>> {
  const payload = { sub: user.email, roles: user.roles, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 86400 };
  const token = await signJwt(payload, env.JWT_SECRET);
  const raw = crypto.randomUUID() + crypto.randomUUID();
  await env.DB.prepare('INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)')
    .bind(user.id, await hashToken(raw), new Date(Date.now() + 7 * 86400000).toISOString()).run();
  return {
    token, tokenType: 'Bearer', expiresInMs: 86400000, email: user.email, fullName: user.full_name,
    mobile: user.phone || '', roles: user.roles, refreshToken: raw, devMode: false,
  };
}

async function rolesFor(env: Env, user: User, wantAdmin: boolean): Promise<void> {
  let desired: number | undefined;
  if (wantAdmin) {
    const superRole = await env.DB.prepare("SELECT id FROM roles WHERE name='ROLE_SUPER_ADMIN'").first<{ id: number }>();
    const adminRole = await env.DB.prepare("SELECT id FROM roles WHERE name='ROLE_ADMIN'").first<{ id: number }>();
    desired = num(superRole?.id) || num(adminRole?.id) || undefined;
  } else {
    const customerRole = await env.DB.prepare("SELECT id FROM roles WHERE name='ROLE_CUSTOMER'").first<{ id: number }>();
    desired = num(customerRole?.id) || undefined;
  }
  await env.DB.prepare('DELETE FROM user_roles WHERE user_id=?').bind(user.id).run();
  if (desired) await env.DB.prepare('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)').bind(user.id, desired).run();
}

// ---------- Public catalogue ----------
const productSelect = `
  SELECT p.id, p.slug, p.name, p.short_description, p.description, p.brand,
         p.is_featured, p.is_new_arrival, p.created_at, p.display_price,
         c.slug AS category_slug, c.name AS category_name
  FROM products p LEFT JOIN categories c ON c.id=p.category_id`;

interface ProductExtras { images: Map<number, string>; stocks: Map<number, number>; reviews: Map<number, number> }

async function productExtras(env: Env, rows: Record<string, unknown>[]): Promise<ProductExtras> {
  const empty: ProductExtras = { images: new Map(), stocks: new Map(), reviews: new Map() };
  if (!rows.length) return empty;
  const ids = rows.map((r) => num(r.id));
  const marks = ids.map(() => '?').join(',');
  const [images, stocks, reviews] = await Promise.all([
    env.DB.prepare(`SELECT product_id, image_url FROM product_images WHERE product_id IN (${marks}) ORDER BY is_primary DESC, sort_order`).bind(...ids).all(),
    env.DB.prepare(`SELECT v.product_id, COALESCE(SUM(i.quantity_available),0) AS stock FROM product_variants v LEFT JOIN inventory i ON i.variant_id=v.id WHERE v.product_id IN (${marks}) GROUP BY v.product_id`).bind(...ids).all(),
    env.DB.prepare(`SELECT product_id, COUNT(*) AS n FROM reviews WHERE is_approved=1 AND product_id IN (${marks}) GROUP BY product_id`).bind(...ids).all(),
  ]);
  const extras: ProductExtras = { images: new Map(), stocks: new Map(), reviews: new Map() };
  for (const row of images.results) if (!extras.images.has(num(row.product_id))) extras.images.set(num(row.product_id), str(row.image_url));
  for (const row of stocks.results) extras.stocks.set(num(row.product_id), num(row.stock));
  for (const row of reviews.results) extras.reviews.set(num(row.product_id), num(row.n));
  return extras;
}

function productDto(r: Record<string, unknown>, extras?: ProductExtras) {
  const id = num(r.id);
  return {
    id, slug: str(r.slug), name: str(r.name),
    shortDescription: str(r.short_description), price: num(r.display_price),
    imageUrl: extras?.images.get(id) || '/brand/favicon.svg', categorySlug: r.category_slug ? str(r.category_slug) : null,
    categoryName: r.category_name ? str(r.category_name) : null, rating: 5,
    reviewCount: extras?.reviews.get(id) ?? 0, inStock: (extras?.stocks.get(id) ?? 0) > 0,
    featured: !!r.is_featured, newArrival: !!r.is_new_arrival,
  };
}

async function productsList(url: URL, env: Env): Promise<unknown> {
  const page = Math.max(0, num(url.searchParams.get('page')));
  const size = Math.min(48, Math.max(1, num(url.searchParams.get('size')) || 12));
  const where: string[] = ['p.is_active=1'];
  const binds: unknown[] = [];
  const category = url.searchParams.get('category');
  const q = url.searchParams.get('q');
  const min = url.searchParams.get('minPrice');
  const max = url.searchParams.get('maxPrice');
  if (category) { where.push('c.slug=?'); binds.push(category); }
  if (q) { where.push('(p.name LIKE ? OR p.short_description LIKE ?)'); binds.push(`%${q}%`, `%${q}%`); }
  if (min) { where.push('CAST(p.display_price AS REAL)>=?'); binds.push(Number(min)); }
  if (max) { where.push('CAST(p.display_price AS REAL)<=?'); binds.push(Number(max)); }
  const sort = url.searchParams.get('sort') || 'newest';
  const order = sort === 'price-asc' ? 'CAST(p.display_price AS REAL) ASC'
    : sort === 'price-desc' ? 'CAST(p.display_price AS REAL) DESC'
    : sort === 'popular' ? 'review_count DESC' : 'p.created_at DESC';
  const clause = `WHERE ${where.join(' AND ')}`;
  const total = num((await env.DB.prepare(`SELECT COUNT(*) AS n FROM products p LEFT JOIN categories c ON c.id=p.category_id ${clause}`).bind(...binds).first<{ n: number }>())?.n);
  const rows = await env.DB.prepare(`${productSelect} ${clause} ORDER BY ${order} LIMIT ? OFFSET ?`).bind(...binds, size, page * size).all();
  const extras = await productExtras(env, rows.results);
  return {
    content: rows.results.map((r) => productDto(r, extras)), page, size, totalElements: total,
    totalPages: Math.ceil(total / size), first: page === 0, last: (page + 1) * size >= total,
  };
}

async function publicProducts(path: string, url: URL, env: Env): Promise<unknown> {
  if (path === '/products/featured' || path === '/products/new-arrivals' || path === '/products/best-sellers') {
    const filter = path.endsWith('featured') ? 'p.is_featured=1'
      : path.endsWith('best-sellers') ? 'EXISTS (SELECT 1 FROM reviews r WHERE r.product_id=p.id AND r.is_approved=1)'
      : 'p.is_new_arrival=1';
    const rows = await env.DB.prepare(`${productSelect} WHERE p.is_active=1 AND ${filter} ORDER BY p.created_at DESC LIMIT 12`).all();
    const extras = await productExtras(env, rows.results);
    return rows.results.map((r) => productDto(r, extras));
  }
  if (path === '/products') return productsList(url, env);
  const slug = decodeURIComponent(path.slice('/products/'.length));
  const row = await env.DB.prepare(`${productSelect} WHERE p.is_active=1 AND p.slug=?`).bind(slug).first();
  if (!row) throw fail('Product not found', 404);
  const images = await env.DB.prepare('SELECT image_url, alt_text, sort_order, is_primary FROM product_images WHERE product_id=? ORDER BY is_primary DESC, sort_order').bind(row.id).all();
  const variants = await env.DB.prepare(
    'SELECT v.*, COALESCE(i.quantity_available,0) AS available FROM product_variants v LEFT JOIN inventory i ON i.variant_id=v.id WHERE v.product_id=?').bind(row.id).all();
  return {
    ...productDto(row, await productExtras(env, [row])), description: str(row.description), brand: str(row.brand),
    images: images.results.map((i) => ({ url: str(i.image_url), altText: str(i.alt_text), sortOrder: num(i.sort_order), primary: !!i.is_primary })),
    variants: variants.results.map((v) => ({ id: num(v.id), sku: str(v.sku), name: str(v.name), price: num(v.price),
      compareAtPrice: v.compare_at_price ? num(v.compare_at_price) : null, availableQuantity: num(v.available) })),
  };
}

async function categories(env: Env): Promise<unknown> {
  const rows = await env.DB.prepare(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id=c.id AND p.is_active=1) AS product_count
     FROM categories c WHERE c.is_active=1 ORDER BY c.sort_order, c.name`).all();
  return rows.results.map((c) => ({ id: num(c.id), name: str(c.name), slug: str(c.slug), description: str(c.description),
    imageUrl: str(c.image_url), productCount: num(c.product_count) }));
}

// ---------- Cart / wishlist ----------
async function cartFor(env: Env, userId: number): Promise<Record<string, unknown>> {
  let cart = await env.DB.prepare('SELECT * FROM carts WHERE user_id=?').bind(userId).first<Record<string, unknown>>();
  if (!cart) {
    await env.DB.prepare('INSERT INTO carts (user_id) VALUES (?)').bind(userId).run();
    cart = await env.DB.prepare('SELECT * FROM carts WHERE user_id=?').bind(userId).first<Record<string, unknown>>();
  }
  return cart!;
}

async function cartData(env: Env, userId: number): Promise<Record<string, unknown>> {
  const cart = await cartFor(env, userId);
  const rows = await env.DB.prepare(
    `SELECT ci.variant_id, ci.quantity, v.sku, v.name AS variant_name, v.price,
            p.slug, p.name AS product_name,
            (SELECT image_url FROM product_images i WHERE i.product_id=p.id ORDER BY i.is_primary DESC, i.sort_order LIMIT 1) AS image_url,
            COALESCE(inv.quantity_available,0) AS available
     FROM cart_items ci
     JOIN product_variants v ON v.id=ci.variant_id
     JOIN products p ON p.id=v.product_id
     LEFT JOIN inventory inv ON inv.variant_id=v.id
     WHERE ci.cart_id=?`).bind(cart.id).all();
  const items = rows.results.map((r) => ({ variantId: num(r.variant_id), productSlug: str(r.slug), productName: str(r.product_name),
    variantName: str(r.variant_name), sku: str(r.sku), imageUrl: str(r.image_url), unitPrice: num(r.price),
    quantity: num(r.quantity), lineTotal: num(r.price) * num(r.quantity), availableQuantity: num(r.available) }));
  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  let discount = 0;
  const code = cart.coupon_code ? str(cart.coupon_code) : null;
  if (code) {
    const coupon = await env.DB.prepare('SELECT * FROM coupons WHERE code=? AND is_active=1').bind(code).first();
    if (coupon && subtotal >= num(coupon.min_order_amount)) {
      discount = str(coupon.discount_type) === 'PERCENTAGE' ? Math.min(subtotal * num(coupon.discount_value) / 100, num(coupon.max_discount) || Infinity) : num(coupon.discount_value);
    }
  }
  const deliveryCharge = subtotal >= 499 || subtotal === 0 ? 0 : 49;
  const tax = 0;
  return { items, itemCount: items.reduce((s, i) => s + i.quantity, 0), subtotal, couponCode: code,
    discount, deliveryCharge, tax, total: Math.max(0, subtotal - discount + deliveryCharge + tax) };
}

const addressDto = (a: Record<string, unknown>) => ({
  id: num(a.id), label: str(a.label), recipientName: str(a.recipient_name), phone: str(a.phone),
  line1: str(a.line1), line2: a.line2 ? str(a.line2) : null, landmark: a.landmark ? str(a.landmark) : null,
  city: str(a.city), state: str(a.state), postalCode: str(a.postal_code), country: str(a.country), defaultAddress: !!a.is_default,
});

async function notifyAdmin(env: Env, type: string, title: string, body: string): Promise<void> {
  await env.DB.prepare('INSERT INTO admin_notifications (type,title,body) VALUES (?,?,?)').bind(type, title, body).run();
}

const normalizePhone = (value: unknown) => str(value).trim().replace(/[\s\-()]/g, '').replace(/^(?:\+?91|0)/, '');

interface ValidAddress {
  label: string; recipientName: string; phone: string; line1: string; line2: string;
  landmark: string; city: string; state: string; postalCode: string; country: string; defaultAddress: boolean;
}

/** Authoritative address constraints. The UI mirrors these, but the server always enforces them. */
function validatedAddress(body: Record<string, unknown>): ValidAddress {
  const clean = (value: unknown, max: number) => str(value).trim().slice(0, max);
  const recipientName = clean(body.recipientName, 120);
  const phone = normalizePhone(body.phone);
  const line1 = clean(body.line1, 200);
  const city = clean(body.city, 80);
  const state = clean(body.state, 80);
  const postalCode = clean(body.postalCode, 10);
  const country = (clean(body.country || 'IN', 2).toUpperCase() || 'IN');
  if (!recipientName) throw fail('Recipient name is required');
  if (!/^[0-9]{10}$/.test(phone)) throw fail('Enter a valid 10-digit mobile number');
  if (!line1) throw fail('Address line 1 is required');
  if (!city) throw fail('City is required');
  if (!state) throw fail('State is required');
  if (!/^[0-9]{6}$/.test(postalCode)) throw fail('Enter a valid 6-digit PIN code');
  return {
    label: clean(body.label, 40) || 'Home', recipientName, phone, line1,
    line2: clean(body.line2, 200), landmark: clean(body.landmark, 200),
    city, state, postalCode, country, defaultAddress: !!body.defaultAddress,
  };
}

const addressSnapshot = (a: Record<string, unknown>) => JSON.stringify({
  name: str(a.recipient_name), recipientName: str(a.recipient_name), phone: str(a.phone),
  line1: str(a.line1), line2: a.line2 ? str(a.line2) : null,
  landmark: a.landmark ? str(a.landmark) : null,
  city: str(a.city), state: str(a.state), postalCode: str(a.postal_code),
  country: str(a.country || 'IN'),
});

// ---------- Main router ----------
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const headers = cors(request, env);
    requestHeaders = headers;
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api\/v1/, '');
    const method = request.method;
    try {
      let body: Record<string, unknown> = {};
      if (['POST', 'PUT'].includes(method)) body = await request.json().catch(() => ({}));

      // Public health/config
      if (path === '/health' && method === 'GET') return ok({ status: 'UP', application: 'Jothi Enterprises' });
      if (path === '/config/google' && method === 'GET') {
        return ok({ enabled: true, clientId: env.GOOGLE_CLIENT_ID });
      }
      if (path === '/config/firebase' && method === 'GET') {
        return ok({ enabled: false, apiKey: '', authDomain: '', projectId: '', appId: '', storageBucket: '', messagingSenderId: '', googleClientId: '' });
      }

      // Google sign-in: server-side token verification, no Firebase SDK
      if (path === '/auth/google/verify' && method === 'POST') {
        const idToken = str(body.idToken);
        if (!idToken) throw fail('idToken required');
        const response = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
        if (!response.ok) throw fail('Invalid Google token', 401);
        const info = await response.json() as Record<string, unknown>;
        if (str(info.aud) !== env.GOOGLE_CLIENT_ID) throw fail('Google token audience mismatch', 401);
        if (str(info.email_verified) !== 'true') throw fail('Google email is not verified', 401);
        const email = str(info.email).toLowerCase();
        if (!email) throw fail('Google email missing', 401);
        const isAdmin = email === env.ADMIN_EMAIL.toLowerCase();
        let user = await userByEmail(env, email);
        if (!user) {
          await env.DB.prepare('INSERT INTO users (full_name, email, password_hash, is_enabled, email_verified_at, firebase_uid) VALUES (?, ?, ?, 1, ?, ?)')
            .bind(str(info.name) || email.split('@')[0], email, crypto.randomUUID(), new Date().toISOString(), str(info.sub)).run();
          user = await userByEmail(env, email);
        }
        if (!user) throw fail('Could not create user', 500);
        await env.DB.prepare('UPDATE users SET firebase_uid=?, is_enabled=1 WHERE id=?').bind(str(info.sub), user.id).run();
        await rolesFor(env, user, isAdmin);
        user = await userByEmail(env, email);
        return ok(await issueSession(env, user!));
      }

      if (path === '/auth/refresh' && method === 'POST') {
        const raw = str(body.refreshToken);
        const row = await env.DB.prepare('SELECT * FROM refresh_tokens WHERE token_hash=?').bind(await hashToken(raw)).first<Record<string, unknown>>();
        if (!row || new Date(str(row.expires_at)) < new Date()) throw fail('Invalid refresh token', 401);
        const user = await env.DB.prepare('SELECT email FROM users WHERE id=?').bind(row.user_id).first<{ email: string }>();
        if (!user) throw fail('Invalid refresh token', 401);
        await env.DB.prepare('DELETE FROM refresh_tokens WHERE id=?').bind(row.id).run();
        const found = await userByEmail(env, user.email);
        return ok(await issueSession(env, found!));
      }
      if (path === '/auth/logout' && method === 'POST') {
        const raw = str(body.refreshToken);
        if (raw) await env.DB.prepare('DELETE FROM refresh_tokens WHERE token_hash=?').bind(await hashToken(raw)).run();
        return ok(null, 'Signed out');
      }

      // Profile
      if (path === '/users/me') {
        const user = await requireUser(request, env);
        const profileRow = await env.DB.prepare('SELECT avatar_url FROM users WHERE id=?').bind(user.id).first<{ avatar_url: string | null }>();
        const avatarUrl = profileRow?.avatar_url ? str(profileRow.avatar_url) : null;
        if (method === 'GET') return ok({ email: user.email, fullName: user.full_name, phone: user.phone, roles: user.roles, firebaseUid: user.firebase_uid, avatarUrl });
        if (method === 'PUT') {
          const fullName = str(body.fullName || user.full_name);
          const phone = normalizePhone(body.phone);
          if (phone && !/^[0-9]{10}$/.test(phone)) throw fail('Enter a valid 10-digit mobile number');
          const avatar = body.avatarUrl === undefined ? avatarUrl : (body.avatarUrl ? str(body.avatarUrl) : null);
          if (avatar && avatar.length > 1_500_000) throw fail('Profile image is too large');
          await env.DB.prepare('UPDATE users SET full_name=?, phone=?, avatar_url=? WHERE id=?').bind(fullName, phone, avatar, user.id).run();
          return ok({ email: user.email, fullName, phone, roles: user.roles, avatarUrl: avatar });
        }
      }

      // Product reviews (customers only)
      const reviewRoute = path.match(/^\/products\/([^/]+)\/reviews$/);
      if (reviewRoute && method === 'POST') {
        const user = await requireUser(request, env);
        const product = await env.DB.prepare('SELECT id FROM products WHERE slug=?').bind(decodeURIComponent(reviewRoute[1])).first<{ id: number }>();
        if (!product) throw fail('Product not found', 404);
        const rating = Math.min(5, Math.max(1, num(body.rating)));
        await env.DB.prepare('INSERT OR REPLACE INTO reviews (product_id,user_id,rating,title,comment,is_approved) VALUES (?,?,?,?,?,1)')
          .bind(product.id, user.id, rating, str(body.title), str(body.comment)).run();
        return ok(null, 'Review submitted', 201);
      }

      // Public catalogue
      if (method === 'GET' && path.startsWith('/products')) return ok(await publicProducts(path, url, env));
      if (method === 'GET' && path === '/categories') return ok(await categories(env));

      // Customer cart / wishlist / addresses / orders
      if (path.startsWith('/cart') || path.startsWith('/wishlist') || path.startsWith('/addresses') ||
          path.startsWith('/orders') || path.startsWith('/checkout') || path.startsWith('/coupons/validate') ||
          path.startsWith('/payments/verify')) {
        const user = await requireUser(request, env);

        if (path === '/cart' && method === 'GET') return ok(await cartData(env, user.id));
        if (path === '/cart' && method === 'DELETE') {
          const cart = await cartFor(env, user.id);
          await env.DB.prepare('DELETE FROM cart_items WHERE cart_id=?').bind(cart.id).run();
          await env.DB.prepare('UPDATE carts SET coupon_code=NULL WHERE id=?').bind(cart.id).run();
          return ok(await cartData(env, user.id));
        }
        if (path === '/cart/items' && method === 'POST') {
          const cart = await cartFor(env, user.id);
          const variantId = num(body.variantId);
          const quantity = Math.max(1, num(body.quantity));
          const inv = await env.DB.prepare('SELECT quantity_available FROM inventory WHERE variant_id=?').bind(variantId).first<{ quantity_available: number }>();
          if (!inv || num(inv.quantity_available) < quantity) throw fail('Insufficient stock');
          await env.DB.prepare(
            'INSERT INTO cart_items (cart_id, variant_id, quantity) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(cart.id, variantId, quantity).run();
          await env.DB.prepare('UPDATE cart_items SET quantity=? WHERE cart_id=? AND variant_id=?').bind(quantity, cart.id, variantId).run();
          return ok(await cartData(env, user.id));
        }
        const cartItem = path.match(/^\/cart\/items\/(\d+)$/);
        if (cartItem && method === 'PUT') {
          const cart = await cartFor(env, user.id);
          await env.DB.prepare('UPDATE cart_items SET quantity=? WHERE cart_id=? AND variant_id=?')
            .bind(Math.max(1, num(url.searchParams.get('quantity'))), cart.id, num(cartItem[1])).run();
          return ok(await cartData(env, user.id));
        }
        if (cartItem && method === 'DELETE') {
          const cart = await cartFor(env, user.id);
          await env.DB.prepare('DELETE FROM cart_items WHERE cart_id=? AND variant_id=?').bind(cart.id, num(cartItem[1])).run();
          return ok(await cartData(env, user.id));
        }
        if (path === '/cart/coupon' && method === 'POST') {
          const code = str(body.code).toUpperCase();
          const coupon = await env.DB.prepare('SELECT * FROM coupons WHERE code=? AND is_active=1').bind(code).first();
          if (!coupon) throw fail('Invalid coupon', 404);
          const cart = await cartFor(env, user.id);
          await env.DB.prepare('UPDATE carts SET coupon_code=? WHERE id=?').bind(code, cart.id).run();
          return ok(await cartData(env, user.id));
        }
        if (path === '/cart/coupon' && method === 'DELETE') {
          const cart = await cartFor(env, user.id);
          await env.DB.prepare('UPDATE carts SET coupon_code=NULL WHERE id=?').bind(cart.id).run();
          return ok(await cartData(env, user.id));
        }
        if (path === '/coupons/validate' && method === 'POST') {
          const code = str(body.code).toUpperCase();
          const data = await cartData(env, user.id);
          const coupon = await env.DB.prepare('SELECT * FROM coupons WHERE code=? AND is_active=1').bind(code).first();
          return ok({ code, description: coupon ? str(coupon.description) : '', subtotal: num(data.subtotal),
            discount: num(data.discount), deliveryCharge: num(data.deliveryCharge), tax: num(data.tax),
            total: num(data.total), applied: !!coupon });
        }

        if (path === '/wishlist' && method === 'GET') {
          const rows = await env.DB.prepare(
            `SELECT p.id, p.slug, p.name, p.short_description, p.display_price,
                    (SELECT image_url FROM product_images i WHERE i.product_id=p.id ORDER BY i.is_primary DESC, i.sort_order LIMIT 1) image_url,
                    c.name category_name, COALESCE(SUM(inv.quantity_available),0) stock
             FROM wishlists w JOIN products p ON p.id=w.product_id LEFT JOIN categories c ON c.id=p.category_id
             LEFT JOIN product_variants v ON v.product_id=p.id LEFT JOIN inventory inv ON inv.variant_id=v.id
             WHERE w.user_id=? GROUP BY p.id`).bind(user.id).all();
          return ok(rows.results.map((r) => ({ productId: num(r.id), slug: str(r.slug), name: str(r.name),
            shortDescription: str(r.short_description), imageUrl: str(r.image_url), price: num(r.display_price),
            categoryName: r.category_name ? str(r.category_name) : null, inStock: num(r.stock) > 0 })));
        }
        const wish = path.match(/^\/wishlist\/(\d+)$/);
        if (wish && method === 'POST') {
          await env.DB.prepare('INSERT OR IGNORE INTO wishlists (user_id, product_id) VALUES (?, ?)').bind(user.id, num(wish[1])).run();
        }
        if (wish && method === 'DELETE') {
          await env.DB.prepare('DELETE FROM wishlists WHERE user_id=? AND product_id=?').bind(user.id, num(wish[1])).run();
        }
        if (wish && ['POST', 'DELETE'].includes(method)) {
          const rows = await env.DB.prepare('SELECT product_id FROM wishlists WHERE user_id=?').bind(user.id).all();
          return ok(rows.results.map((r) => num(r.product_id)));
        }

        if (path === '/addresses' && method === 'GET') {
          const rows = await env.DB.prepare('SELECT * FROM addresses WHERE user_id=? ORDER BY is_default DESC, id').bind(user.id).all();
          return ok(rows.results.map((a) => ({ id: num(a.id), label: str(a.label), recipientName: str(a.recipient_name), phone: str(a.phone),
            line1: str(a.line1), line2: a.line2 ? str(a.line2) : null, landmark: a.landmark ? str(a.landmark) : null,
            city: str(a.city), state: str(a.state), postalCode: str(a.postal_code), country: str(a.country), defaultAddress: !!a.is_default })));
        }
        if (path === '/addresses' && method === 'POST') {
          const a = validatedAddress(body);
          const insert = await env.DB.prepare(
            `INSERT INTO addresses (user_id,label,recipient_name,phone,line1,line2,landmark,city,state,postal_code,country,is_default)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).bind(user.id, a.label, a.recipientName, a.phone, a.line1,
              a.line2, a.landmark, a.city, a.state, a.postalCode, a.country, a.defaultAddress ? 1 : 0).run();
          const saved = await env.DB.prepare('SELECT * FROM addresses WHERE id=?').bind(insert.meta.last_row_id).first<Record<string, unknown>>();
          return ok(saved ? addressDto(saved) : null, 'Address saved', 201);
        }
        const address = path.match(/^\/addresses\/(\d+)$/);
        if (address && method === 'PUT') {
          const a = validatedAddress(body);
          await env.DB.prepare(
            `UPDATE addresses SET label=?,recipient_name=?,phone=?,line1=?,line2=?,landmark=?,city=?,state=?,postal_code=?,country=?,is_default=? WHERE id=? AND user_id=?`)
            .bind(a.label, a.recipientName, a.phone, a.line1, a.line2, a.landmark,
              a.city, a.state, a.postalCode, a.country, a.defaultAddress ? 1 : 0, num(address[1]), user.id).run();
          const updated = await env.DB.prepare('SELECT * FROM addresses WHERE id=? AND user_id=?').bind(num(address[1]), user.id).first<Record<string, unknown>>();
          return ok(updated ? addressDto(updated) : null, 'Address updated');
        }
        if (address && method === 'DELETE') {
          await env.DB.prepare('DELETE FROM addresses WHERE id=? AND user_id=?').bind(num(address[1]), user.id).run();
          return ok(null, 'Address deleted');
        }

        if (path === '/checkout/summary' && method === 'GET') {
          const data = await cartData(env, user.id);
          const addressId = num(url.searchParams.get('addressId'));
          const addressRow = await env.DB.prepare('SELECT * FROM addresses WHERE user_id=? ORDER BY (id=?) DESC, is_default DESC LIMIT 1').bind(user.id, addressId).first();
          return ok({ ...data, address: addressRow ? addressDto(addressRow) : null, paymentStage: str(addressRow ? 'address' : 'cart') });
        }

        if (path === '/orders' && method === 'POST') {
          const data = await cartData(env, user.id);
          if (!num(data.itemCount)) throw fail('Cart is empty');
          const addressId = num(body.addressId);
          if (!addressId) throw fail('Select a delivery address before placing an order');
          const address = await env.DB.prepare('SELECT * FROM addresses WHERE id=? AND user_id=?').bind(addressId, user.id).first();
          if (!address) throw fail('Address not found', 404);
          if (!str(address.phone) || !str(address.city) || !str(address.postal_code)) {
            throw fail('Your saved address is incomplete. Please edit it before placing an order.');
          }
          if (str(body.paymentMethod || 'COD') !== 'COD') throw fail('Only cash on delivery is available');
          const result = await env.DB.prepare(
            `INSERT INTO orders (order_number,user_id,status,subtotal,discount,delivery_charge,tax,total,coupon_code,address_snapshot,payment_status,payment_method)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`)
            .bind(`JE${Date.now().toString(36).toUpperCase()}`, user.id, 'PENDING_PAYMENT', String(data.subtotal), String(data.discount),
              String(data.deliveryCharge), String(data.tax), String(data.total), data.couponCode,
              addressSnapshot(address),
              'PENDING_COD', 'COD').run();
          const orderId = num(result.meta.last_row_id);
          for (const item of data.items as Array<Record<string, unknown>>) {
            await env.DB.prepare(
              'INSERT INTO order_items (order_id,variant_id,product_name,variant_name,sku,image_url,unit_price,quantity,line_total) VALUES (?,?,?,?,?,?,?,?,?)')
              .bind(orderId, item.variantId, item.productName, item.variantName, item.sku, item.imageUrl,
                String(item.unitPrice), item.quantity, String(item.lineTotal)).run();
          }
          const cart = await cartFor(env, user.id);
          await env.DB.prepare('DELETE FROM cart_items WHERE cart_id=?').bind(cart.id).run();
          const order = await env.DB.prepare('SELECT * FROM orders WHERE id=?').bind(orderId).first();
          return ok({ order: { ...order, total: num(order?.total) },
            payment: { enabled: false, keyId: '', orderId: '', amount: String(data.total), currency: 'INR' } }, 'Order placed', 201);
        }
        if (path === '/orders' && method === 'GET') {
          const page = Math.max(0, num(url.searchParams.get('page')));
          const size = Math.min(50, num(url.searchParams.get('size')) || 10);
          const total = num((await env.DB.prepare('SELECT COUNT(*) n FROM orders WHERE user_id=?').bind(user.id).first<{ n: number }>())?.n);
          const rows = await env.DB.prepare('SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC LIMIT ? OFFSET ?').bind(user.id, size, page * size).all();
          const itemInfo = new Map<number, { count: number; names: string[] }>();
          const ids = rows.results.map((o) => num(o.id));
          if (ids.length) {
            const marks = ids.map(() => '?').join(',');
            const itemRows = await env.DB.prepare(`SELECT order_id, product_name, quantity FROM order_items WHERE order_id IN (${marks}) ORDER BY id`).bind(...ids).all();
            for (const i of itemRows.results) {
              const orderId = num(i.order_id);
              const info = itemInfo.get(orderId) ?? { count: 0, names: [] };
              info.count += num(i.quantity);
              const name = str(i.product_name);
              if (name && !info.names.includes(name)) info.names.push(name);
              itemInfo.set(orderId, info);
            }
          }
          return ok({ content: rows.results.map((o) => {
            const info = itemInfo.get(num(o.id));
            return { orderNumber: str(o.order_number), status: str(o.status),
              paymentStatus: str(o.payment_status), total: num(o.total), createdAt: str(o.created_at),
              itemCount: info?.count ?? 0, productNames: info?.names.join(', ') || 'Order' };
          }),
            page, size, totalElements: total, totalPages: Math.ceil(total / size), first: page === 0, last: (page + 1) * size >= total });
        }
        const orderNo = path.match(/^\/orders\/([^/]+)$/);
        if (orderNo && method === 'GET') {
          const order = await env.DB.prepare('SELECT * FROM orders WHERE order_number=? AND user_id=?').bind(decodeURIComponent(orderNo[1]), user.id).first();
          if (!order) throw fail('Order not found', 404);
          const items = await env.DB.prepare('SELECT * FROM order_items WHERE order_id=?').bind(order.id).all();
          const shipment = await env.DB.prepare('SELECT * FROM shipments WHERE order_id=? ORDER BY id DESC LIMIT 1').bind(order.id).first();
          let addressSnapshot = str(order.address_snapshot);
          try {
            const a = JSON.parse(addressSnapshot) as Record<string, unknown>;
            addressSnapshot = [a.recipientName, a.name, a.line1, a.line2, a.city, a.state, a.postalCode]
              .filter(Boolean).map((v) => str(v)).join('\n');
          } catch { /* keep raw snapshot */ }
          return ok({ ...order, total: num(order.total), deliveryCharge: num(order.delivery_charge),
            orderNumber: str(order.order_number), status: str(order.status),
            paymentStatus: str(order.payment_status), paymentMethod: str(order.payment_method),
            createdAt: str(order.created_at), updatedAt: str(order.updated_at),
            couponCode: order.coupon_code ? str(order.coupon_code) : null,
            subtotal: num(order.subtotal), discount: num(order.discount), tax: num(order.tax),
            addressSnapshot,
            shipment: shipment ? { status: str(shipment.status), carrier: str(shipment.carrier), trackingNumber: str(shipment.tracking_number) } : null,
            items: items.results.map((i) => ({
              productName: str(i.product_name), variantName: i.variant_name ? str(i.variant_name) : null,
              sku: str(i.sku), imageUrl: i.image_url ? str(i.image_url) : null,
              unitPrice: num(i.unit_price), quantity: num(i.quantity), lineTotal: num(i.line_total),
            })) });
        }
        const cancel = path.match(/^\/orders\/([^/]+)\/cancel$/);
        if (cancel && method === 'POST') {
          const number = decodeURIComponent(cancel[1]);
          const reason = str(body.reason);
          await env.DB.prepare("UPDATE orders SET status='CANCELLED', cancel_reason=? WHERE order_number=? AND user_id=?")
            .bind(reason, number, user.id).run();
          await notifyAdmin(env, 'ORDER_CANCELLED', `Order ${number} cancelled`, `Reason: ${reason || 'Not given'}`);
          return ok(null, 'Order cancelled');
        }
        if (path.startsWith('/payments/verify') && method === 'POST') {
          throw fail('Online payment verification is not available on the zero-cost build; choose COD', 501);
        }
      }

      // ---------- Admin API ----------
      if (path.startsWith('/admin/')) {
        const adminUser = await requireAdmin(request, env);
        if (path === '/admin/dashboard' && method === 'GET') {
          const count = (q: string) => env.DB.prepare(q).first<{ n: number }>().then((r) => num(r?.n));
          const [totalOrders, totalCustomers, totalProducts, lowStockItems, pendingPayments] = await Promise.all([
            count('SELECT COUNT(*) n FROM orders'), count('SELECT COUNT(*) n FROM users'),
            count('SELECT COUNT(*) n FROM products'),
            count('SELECT COUNT(*) n FROM inventory WHERE quantity_available<low_stock_threshold'),
            count("SELECT COUNT(*) n FROM orders WHERE payment_status LIKE 'PENDING%'"),
          ]);
          return ok({ totalOrders, totalRevenue: 0, totalCustomers, totalProducts, lowStockItems, pendingPayments, recentOrders: [] });
        }
        if (path === '/admin/products' && method === 'GET') {
          const page = Math.max(0, num(url.searchParams.get('page')));
          const size = 20;
          const total = num((await env.DB.prepare('SELECT COUNT(*) n FROM products').first<{ n: number }>())?.n);
          const rows = await env.DB.prepare(`${productSelect} ORDER BY p.id DESC LIMIT ? OFFSET ?`).bind(size, page * size).all();
          const extras = await productExtras(env, rows.results);
          return ok({ content: rows.results.map((r) => ({ ...productDto(r, extras), categoryName: r.category_name ? str(r.category_name) : null })),
            page, size, totalElements: total, totalPages: Math.ceil(total / size), first: page === 0, last: (page + 1) * size >= total });
        }
        if (path === '/admin/inventory' && method === 'GET') {
          const rows = await env.DB.prepare(
            `SELECT i.*, v.sku, p.name product_name, v.name variant_name, v.price FROM inventory i
             JOIN product_variants v ON v.id=i.variant_id JOIN products p ON p.id=v.product_id ORDER BY p.name`).all();
          return ok(rows.results.map((r) => ({ variantId: num(r.variant_id), sku: str(r.sku), productName: str(r.product_name),
            variantName: str(r.variant_name), price: num(r.price), available: num(r.quantity_available),
            reserved: num(r.quantity_reserved), onHand: num(r.quantity_available), lowStockThreshold: num(r.low_stock_threshold),
            lowStock: num(r.quantity_available) < num(r.low_stock_threshold) })));
        }
        const adjust = path.match(/^\/admin\/inventory\/(\d+)$/);
        if (adjust && method === 'PUT') {
          const delta = num(url.searchParams.get('delta'));
          const row = await env.DB.prepare('SELECT quantity_available FROM inventory WHERE variant_id=?').bind(num(adjust[1])).first<{ quantity_available: number }>();
          if (!row) throw fail('Inventory not found', 404);
          const next = Math.max(0, num(row.quantity_available) + delta);
          await env.DB.prepare('UPDATE inventory SET quantity_available=? WHERE variant_id=?').bind(next, num(adjust[1])).run();
          await env.DB.prepare('INSERT INTO inventory_transactions (variant_id,change_type,quantity_change,quantity_after,notes) VALUES (?,?,?,?,?)')
            .bind(num(adjust[1]), delta >= 0 ? 'ADMIN_ADD' : 'ADMIN_REMOVE', delta, next, str(url.searchParams.get('notes'))).run();
          return ok(null, 'Stock updated');
        }
        if (path === '/admin/categories' && method === 'GET') return ok(await categories(env));
        if (path === '/admin/coupons' && method === 'GET') {
          const rows = await env.DB.prepare('SELECT * FROM coupons ORDER BY id DESC').all();
          return ok(rows.results.map((c) => ({ id: num(c.id), code: str(c.code), description: str(c.description),
            discountType: str(c.discount_type), discountValue: num(c.discount_value), minOrderAmount: num(c.min_order_amount),
            maxDiscount: c.max_discount ? num(c.max_discount) : null, usageLimit: c.usage_limit ? num(c.usage_limit) : null,
            usedCount: num(c.used_count), active: !!c.is_active })));
        }
        if (path === '/admin/customers' && method === 'GET') {
          const rows = await env.DB.prepare(
            `SELECT u.*, (SELECT COUNT(*) FROM orders o WHERE o.user_id=u.id) orders FROM users u ORDER BY u.id DESC`).all();
          return ok({ content: rows.results.map((u) => ({ id: num(u.id), fullName: str(u.full_name), email: str(u.email),
            phone: u.phone ? str(u.phone) : null, enabled: !!u.is_enabled, locked: !!u.is_locked, roles: [], orderCount: num(u.orders), createdAt: str(u.created_at) })),
            page: 0, size: 20, totalElements: rows.results.length, totalPages: 1, first: true, last: true });
        }
        if (path === '/admin/orders' && method === 'GET') {
          const rows = await env.DB.prepare(
            `SELECT o.*,
              (SELECT carrier FROM shipments s WHERE s.order_id=o.id ORDER BY s.id DESC LIMIT 1) AS ship_carrier,
              (SELECT tracking_number FROM shipments s WHERE s.order_id=o.id ORDER BY s.id DESC LIMIT 1) AS ship_tracking,
              (SELECT status FROM shipments s WHERE s.order_id=o.id ORDER BY s.id DESC LIMIT 1) AS ship_status
             FROM orders o ORDER BY o.created_at DESC LIMIT 100`).all();
          const itemMap = new Map<number, Array<{ productName: string; sku: string; quantity: number; lineTotal: number; imageUrl: string | null }>>();
          const ids = rows.results.map((o) => num(o.id));
          if (ids.length) {
            const marks = ids.map(() => '?').join(',');
            const itemRows = await env.DB.prepare(`SELECT * FROM order_items WHERE order_id IN (${marks})`).bind(...ids).all();
            for (const i of itemRows.results) {
              const orderId = num(i.order_id);
              const list = itemMap.get(orderId) ?? [];
              list.push({ productName: str(i.product_name), sku: str(i.sku), quantity: num(i.quantity),
                lineTotal: num(i.line_total), imageUrl: i.image_url ? str(i.image_url) : null });
              itemMap.set(orderId, list);
            }
          }
          return ok({ content: rows.results.map((o) => ({ orderNumber: str(o.order_number), status: str(o.status),
            paymentStatus: str(o.payment_status), total: num(o.total), createdAt: str(o.created_at), items: itemMap.get(num(o.id)) ?? [],
            shipment: o.ship_carrier ? { carrier: str(o.ship_carrier), trackingNumber: str(o.ship_tracking), status: str(o.ship_status) } : null,
            refunds: [] })),
            page: 0, size: 20, totalElements: rows.results.length, totalPages: 1, first: true, last: true });
        }
        if (path === '/admin/cancelled-orders' && method === 'GET') {
          const rows = await env.DB.prepare("SELECT order_number,total,created_at,payment_status,cancel_reason FROM orders WHERE status='CANCELLED' ORDER BY created_at DESC").all();
          return ok(rows.results.map((o) => ({ orderNumber: str(o.order_number), total: num(o.total),
            paymentStatus: str(o.payment_status), createdAt: str(o.created_at), reason: str(o.cancel_reason) })));
        }
        const orderStatus = path.match(/^\/admin\/orders\/([^/]+)\/status$/);
        if (orderStatus && method === 'PUT') {
          await env.DB.prepare('UPDATE orders SET status=? WHERE order_number=?')
            .bind(str(body.status), decodeURIComponent(orderStatus[1])).run();
          return ok(null, 'Status updated');
        }
        const shipment = path.match(/^\/admin\/orders\/([^/]+)\/shipment$/);
        if (shipment && method === 'POST') {
          const row = await env.DB.prepare('SELECT id FROM orders WHERE order_number=?')
            .bind(decodeURIComponent(shipment[1])).first<{ id: number }>();
          if (!row) throw fail('Order not found', 404);
          await env.DB.prepare('INSERT INTO shipments (order_id,carrier,tracking_number,status) VALUES (?,?,?,?)')
            .bind(row.id, str(body.carrier || 'Blue Dart'), str(body.trackingNumber), 'SHIPPED').run();
          await env.DB.prepare("UPDATE orders SET status='SHIPPED' WHERE id=?").bind(row.id).run();
          return ok(null, 'Shipment added');
        }
        if (path === '/admin/reports/summary' && method === 'GET') {
          const count = async (q: string) => num((await env.DB.prepare(q).first<{ n: number }>())?.n);
          return ok({ revenue: 0, totalOrders: await count('SELECT COUNT(*) n FROM orders'), paidOrders: 0,
            pendingOrders: await count("SELECT COUNT(*) n FROM orders WHERE payment_status LIKE 'PENDING%'"), codOrders: 0,
            cancelledOrders: await count("SELECT COUNT(*) n FROM orders WHERE status='CANCELLED'"),
            totalCustomers: await count('SELECT COUNT(*) n FROM users'),
            lowStockItems: await count('SELECT COUNT(*) n FROM inventory WHERE quantity_available<low_stock_threshold'), topProducts: [] });
        }
        if (path === '/admin/payments' && method === 'GET') return ok([]);
        if (path === '/admin/refunds' && method === 'GET') return ok([]);
        if (path === '/admin/reviews' && method === 'GET') {
          const rows = await env.DB.prepare(
            'SELECT r.*, p.name product_name, u.email user_email FROM reviews r JOIN products p ON p.id=r.product_id JOIN users u ON u.id=r.user_id ORDER BY r.id DESC').all();
          return ok({ content: rows.results.map((r) => ({ id: num(r.id), productName: str(r.product_name), userEmail: str(r.user_email),
            rating: num(r.rating), title: str(r.title), comment: str(r.comment), approved: !!r.is_approved, createdAt: str(r.created_at) })),
            page: 0, size: 20, totalElements: rows.results.length, totalPages: 1, first: true, last: true });
        }
        if (path === '/admin/admins' && method === 'GET') {
          const rows = await env.DB.prepare(
            `SELECT u.* FROM users u JOIN user_roles ur ON ur.user_id=u.id JOIN roles r ON r.id=ur.role_id
             WHERE r.name IN ('ROLE_ADMIN','ROLE_SUPER_ADMIN')`).all();
          return ok({ content: rows.results.map((u) => ({ id: num(u.id), fullName: str(u.full_name), email: str(u.email),
            phone: u.phone ? str(u.phone) : null, roles: adminUser.roles, enabled: !!u.is_enabled })),
            page: 0, size: 20, totalElements: rows.results.length, totalPages: 1, first: true, last: true });
        }
        if (path === '/admin/notifications' && method === 'GET') {
          // Low-stock alerts are generated once per SKU while the previous alert is unread.
          const lowRows = await env.DB.prepare(
            `SELECT v.sku, p.name product_name, i.quantity_available, i.low_stock_threshold
             FROM inventory i JOIN product_variants v ON v.id=i.variant_id JOIN products p ON p.id=v.product_id
             WHERE i.quantity_available < i.low_stock_threshold`).all();
          for (const row of lowRows.results) {
            const sku = str(row.sku);
            const existing = await env.DB.prepare(
              "SELECT id FROM admin_notifications WHERE type='LOW_STOCK' AND title LIKE ? AND read_at IS NULL")
              .bind(`%${sku}%`).first();
            if (!existing) {
              await notifyAdmin(env, 'LOW_STOCK', `Low stock: ${sku}`,
                `${str(row.product_name)} has ${num(row.quantity_available)} left (threshold ${num(row.low_stock_threshold)}).`);
            }
          }
          const weekly = await env.DB.prepare(
            "SELECT id FROM admin_notifications WHERE type='WEEKLY_REPORT' AND created_at >= datetime('now','-7 days')").first();
          if (!weekly) {
            const orders = num((await env.DB.prepare(
              "SELECT COUNT(*) n FROM orders WHERE created_at >= datetime('now','-7 days')").first<{ n: number }>())?.n);
            await notifyAdmin(env, 'WEEKLY_REPORT', 'Weekly store report', `Last 7 days: ${orders} order(s).`);
          }
          const rows = await env.DB.prepare('SELECT * FROM admin_notifications ORDER BY id DESC LIMIT 50').all();
          return ok(rows.results.map((n) => ({ id: num(n.id), type: str(n.type), title: str(n.title),
            body: str(n.body), createdAt: str(n.created_at), read: !!n.read_at })));
        }
        const noteRead = path.match(/^\/admin\/notifications\/(\d+)\/read$/);
        if (noteRead && method === 'POST') {
          await env.DB.prepare("UPDATE admin_notifications SET read_at=strftime('%Y-%m-%d %H:%M:%f','now') WHERE id=?")
            .bind(num(noteRead[1])).run();
          return ok(null, 'Marked as read');
        }
        if (path === '/admin/weekly-report' && method === 'GET') {
          const count = (q: string) => env.DB.prepare(q).first<{ n: number }>().then((r) => num(r?.n));
          const [orders, cancelled, newCustomers, lowStock] = await Promise.all([
            count("SELECT COUNT(*) n FROM orders WHERE created_at >= datetime('now','-7 days')"),
            count("SELECT COUNT(*) n FROM orders WHERE status='CANCELLED' AND created_at >= datetime('now','-7 days')"),
            count("SELECT COUNT(*) n FROM users WHERE created_at >= datetime('now','-7 days')"),
            count('SELECT COUNT(*) n FROM inventory WHERE quantity_available < low_stock_threshold'),
          ]);
          return ok({ orders, cancelled, newCustomers, lowStock,
            from: new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
            to: new Date().toISOString().slice(0, 10) });
        }
        throw fail(`Admin endpoint not implemented: ${method} ${path}`, 501);
      }

      throw fail(`Unknown endpoint: ${method} ${path}`, 404);
    } catch (e) {
      const err = e as ApiError;
      const status = err.status || 500;
      headers.set('Content-Type', 'application/json');
      return new Response(JSON.stringify({ success: false, message: err.message || 'Unexpected error', errors: {}, timestamp: new Date().toISOString() }),
        { status, headers });
    }
  },
};
