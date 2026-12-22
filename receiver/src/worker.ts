// Contact form receiver (plan U1). The Worker runs first only for /api/*; all other requests are the static page.
// POST /api/contact takes {name, email, message, hp_x} as JSON (page script, JSON answers) or as a plain form post (HTML answers).
// hp_x is the hidden trap field: when filled the post is still stored, marked trapped = 1.
// Every post must carry a Cloudflare Turnstile token (the "are you human" check); without a good one nothing is stored.
// Messages that look like advertising (looksLikeAd) are stored, marked trapped = 2, and not mailed.
// Rules: all SQL uses ? and .bind(); the salt is a secret; all state (limits) lives in D1; every database error is logged
// without personal data (only a fixed error class); HTML pages contain fixed text only, never a submitted value.
import { contact } from "../../content/content.json";

export type Env = { DB: D1Database; CONTACT_SALT?: string; TURNSTILE_SECRET?: string; ASSETS: Fetcher; MAIL?: SendEmail };

// Sender for the notification mail; must be on the Email Routing domain. The binding itself only
// allows Pieter's verified address as recipient (cloudflare.config.ts).
const NOTIFY_FROM = { email: "website@pieterduijst.com", name: "Pieter Duijst website" };
const NOTIFY_TO = "pieterduijst@gmail.com";

// Tell Pieter a message arrived. The submission is already stored, so a failed mail only logs:
// the visitor still gets "thank you" and nothing is lost. Trapped (likely bot) posts send no mail.
async function notify(env: Env, input: { name: string; email: string; message: string }): Promise<void> {
	if (!env.MAIL) return;
	try {
		await env.MAIL.send({
			from: NOTIFY_FROM,
			to: NOTIFY_TO,
			replyTo: input.email,
			subject: `Website message from ${input.name}`,
			text: `New message from the contact form on your website.\n\nName: ${input.name}\nEmail: ${input.email}\n\nMessage:\n${input.message || "(no message)"}\n\nReply to this email to answer ${input.name} directly.\n`,
		});
	} catch (e) {
		log("error", "notify_failed", { error: e instanceof Error && "code" in e ? String((e as { code: unknown }).code) : "unknown" });
	}
}

// Limits in one place (plan KTD6, KTD8).
export const PER_SENDER_PER_HOUR = 3;
export const PER_NET48_PER_HOUR = 10;
export const DAILY_CEILING = 200;
const MAX_BODY_BYTES = 16 * 1024;
const MAX_NAME = 100;
const MAX_EMAIL = 254;
const MAX_MESSAGE = 1000;
const MIN_SALT = 32;
const HOUR_MS = 3_600_000;
const ROUTE = "/api/contact";

// TikTok address from content/content.json (key contact.tiktok), so it is never typed twice. Only an https link is used.
const TIKTOK = typeof contact?.tiktok === "string" && contact.tiktok.startsWith("https://") ? contact.tiktok : "";

type Field = "name" | "email" | "message";
// ---------- spam checks ----------

// Turnstile: the action set on the page's widget, and the only addresses a token may come from.
const TURNSTILE_ACTION = "contact";
const TURNSTILE_HOSTS = new Set(["pieterduijst.com", "www.pieterduijst.com", "pieter-receiver.pieterduijst.workers.dev"]);
const TOKEN_FIELD = "cf-turnstile-response";

// Asks Cloudflare whether the token is good. Any doubt (no answer, wrong page, used token) counts as no.
async function isHuman(token: string, secret: string, ip: string): Promise<boolean> {
	if (!token || token.length > 2048) return false;
	try {
		const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
			method: "POST",
			body: new URLSearchParams({ secret, response: token, remoteip: ip }),
			signal: AbortSignal.timeout(10_000),
		});
		if (!res.ok) throw new Error("siteverify status");
		const r = (await res.json()) as { success?: boolean; action?: string; hostname?: string };
		return r.success === true && r.action === TURNSTILE_ACTION && TURNSTILE_HOSTS.has(r.hostname ?? "");
	} catch {
		log("error", "turnstile_unreachable");
		return false;
	}
}

// Web links, and phrases only advertisers use. Single words such as "casino", "SEO" or "gambling" are left out on
// purpose: someone asking for coaching may well write them.
const LINK = /https?:\/\/|\bwww\.|<a\s|\[url/i;
const AD_PHRASES = /\b(1xbet|1win|mostbet|online casinos?|casino ?(bonus|reviews?)|free spins|sports betting|viagra|cialis|backlinks?|guest posts?|seo (services?|agency|packages?)|(website|targeted|more) (traffic|visitors))\b/i;
export const looksLikeAd = (i: { name: string; message: string }): boolean => LINK.test(`${i.name}\n${i.message}`) || AD_PHRASES.test(`${i.name}\n${i.message}`);

type Outcome =
	| { status: 200; error?: undefined }
	| { status: 400; error: "invalid"; field: Field }
	| { status: 403; error: "forbidden" | "check_failed" }
	| { status: 413; error: "too_large" }
	| { status: 429; error: "rate_limited" }
	| { status: 500; error: "failed" }
	| { status: 503; error: "unavailable" };

const BASE_HEADERS = {
	"cache-control": "no-store",
	"x-content-type-options": "nosniff",
	"x-robots-tag": "noindex",
	"content-security-policy": "default-src 'none'; frame-ancestors 'none'",
};

const json = (data: unknown, status: number, extra: Record<string, string> = {}) =>
	new Response(JSON.stringify(data), { status, headers: { ...BASE_HEADERS, "content-type": "application/json; charset=utf-8", ...extra } });

// Structured log lines. Callers pass only fixed words and counts, never input, addresses or error messages.
const log = (level: "info" | "warn" | "error", event: string, extra: Record<string, string | number> = {}) =>
	console[level](JSON.stringify({ event, route: ROUTE, ...extra }));

// ---------- responses ----------

const FIELD_TEXT: Record<Field, string> = {
	name: "Please enter your name (up to 100 characters).",
	email: "Please enter a valid email address.",
	message: "Your message is too long. Please keep it under 1000 characters.",
};

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function page(status: number, title: string, lines: string[], withTiktok: boolean): Response {
	const tiktok = withTiktok && TIKTOK ? `<p>You can also send Pieter a message on <a href="${escapeHtml(TIKTOK)}">TikTok</a>.</p>` : "";
	const body = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title>
<style>body{font:18px/1.5 system-ui,sans-serif;max-width:36rem;margin:4rem auto;padding:0 1.25rem;color:#000;background:#fff}a{color:#0b4bd8}</style></head>
<body><h1>${title}</h1>${lines.map((l) => `<p>${l}</p>`).join("")}${tiktok}<p><a href="/#booking">Back to the page</a></p></body>
</html>`;
	return new Response(body, {
		status,
		headers: { ...BASE_HEADERS, "content-type": "text/html; charset=utf-8", "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'" },
	});
}

function respond(o: Outcome, wantsJson: boolean): Response {
	if (wantsJson) {
		if (o.status === 200) return json({ ok: true }, 200);
		return json(o.status === 400 ? { ok: false, error: o.error, field: o.field } : { ok: false, error: o.error }, o.status);
	}
	switch (o.status) {
		case 200:
			return page(200, "Thank you", ["Your message has arrived. Pieter will get back to you."], false);
		case 400:
			return page(400, "Please check the form", [FIELD_TEXT[o.field], "Go back to the form to fix it; what you typed is still there."], false);
		case 403:
			if (o.error === "check_failed") return page(403, "Please try again", ["The check that you are human did not finish. Go back to the form and try again; what you typed is still there."], true);
			return page(403, "Your message did not go through", ["Sorry, your message did not go through."], true);
		case 413:
			return page(413, "Please check the form", ["What you sent is too long.", "Go back to the form and shorten your message."], false);
		case 429:
			return page(429, "Please try again later", ["Too many messages have been sent just now. Please try again later."], true);
		default:
			return page(o.status, "Your message did not go through", ["Sorry, your message did not go through. Go back to the form to try again; what you typed is still there."], true);
	}
}

// ---------- input ----------

class TooLarge extends Error {}

// Reads the body but stops as soon as it passes the size cap, so a large body is never read whole.
async function readCapped(req: Request): Promise<Uint8Array> {
	const declared = Number(req.headers.get("content-length"));
	if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) throw new TooLarge();
	if (!req.body) return new Uint8Array();
	const reader = req.body.getReader();
	const chunks: Uint8Array[] = [];
	let size = 0;
	for (;;) {
		const { done, value } = await reader.read();
		if (done) break;
		size += value.byteLength;
		if (size > MAX_BODY_BYTES) {
			await reader.cancel();
			throw new TooLarge();
		}
		chunks.push(value);
	}
	const out = new Uint8Array(size);
	let at = 0;
	for (const c of chunks) {
		out.set(c, at);
		at += c.byteLength;
	}
	return out;
}

// JSON or form fields as plain strings. Anything unreadable becomes empty fields, which fail validation.
async function parseFields(bytes: Uint8Array, contentType: string, wantsJson: boolean): Promise<Record<string, string>> {
	const pick = (get: (k: string) => unknown) => {
		const out: Record<string, string> = {};
		for (const k of ["name", "email", "message", "hp_x", TOKEN_FIELD]) {
			const v = get(k);
			out[k] = typeof v === "string" ? v : "";
		}
		return out;
	};
	try {
		if (wantsJson) {
			const data: unknown = JSON.parse(new TextDecoder().decode(bytes));
			const obj = data && typeof data === "object" && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
			return pick((k) => obj[k]);
		}
		const form = await new Response(bytes, { headers: { "content-type": contentType || "application/x-www-form-urlencoded" } }).formData();
		return pick((k) => form.get(k));
	} catch {
		return pick(() => "");
	}
}

// No whitespace, @ or any of <>()[]\,;:" inside the parts of the address.
const EMAIL_SHAPE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[^\s@<>()[\]\\,;:"]+$/;
// C0 and C1 control characters (and DEL), plus the Unicode bidi controls. The message may contain \n and \t.
const CONTROLS = /[\u0000-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069]/;
const CONTROLS_IN_MESSAGE = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F\u200E\u200F\u202A-\u202E\u2066-\u2069]/;
const length = (s: string) => [...s].length;

function validate(f: Record<string, string>): { name: string; email: string; message: string } | Field {
	const crlf = f.message.replace(/\r\n/g, "\n");
	if (CONTROLS.test(f.name)) return "name";
	if (CONTROLS.test(f.email)) return "email";
	if (CONTROLS_IN_MESSAGE.test(crlf)) return "message";
	const name = f.name.trim();
	const email = f.email.trim();
	const message = crlf.trim();
	if (length(name) < 1 || length(name) > MAX_NAME) return "name";
	if (email.length > MAX_EMAIL || !EMAIL_SHAPE.test(email)) return "email";
	if (length(message) > MAX_MESSAGE) return "message";
	return { name, email, message };
}

// ---------- sender key ----------

type Address = { v4: string } | { v6: number[] };

// Parses CF-Connecting-IP strictly. An IPv4-mapped IPv6 address (::ffff:a.b.c.d) becomes plain IPv4. Anything else is null.
export function parseAddress(raw: string): Address | null {
	const addr = raw.trim().toLowerCase();
	const v4 = (s: string) => {
		const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
		const n = m ? m.slice(1).map(Number) : [];
		return m && n.every((x) => x <= 255) ? n : null;
	};
	if (!addr.includes(":")) {
		const n = v4(addr);
		return n ? { v4: n.join(".") } : null;
	}
	const halves = addr.split("::");
	if (halves.length > 2) return null;
	// Groups of one side of "::". A dotted IPv4 tail is allowed only at the very end of the address.
	const groups = (part: string, last: boolean): number[] | null => {
		const out: number[] = [];
		const items = part ? part.split(":") : [];
		for (let i = 0; i < items.length; i++) {
			const g = items[i];
			const n = last && i === items.length - 1 && g.includes(".") ? v4(g) : null;
			if (n) out.push((n[0] << 8) | n[1], (n[2] << 8) | n[3]);
			else if (/^[0-9a-f]{1,4}$/.test(g)) out.push(parseInt(g, 16));
			else return null;
		}
		return out;
	};
	const head = groups(halves[0], halves.length === 1);
	const tail = halves.length === 2 ? groups(halves[1], true) : [];
	if (!head || !tail) return null;
	if (halves.length === 1 ? head.length !== 8 : head.length + tail.length > 7) return null;
	const full = [...head, ...Array(8 - head.length - tail.length).fill(0), ...tail];
	if (full.slice(0, 5).every((g) => g === 0) && full[5] === 0xffff) {
		return { v4: [full[6] >> 8, full[6] & 255, full[7] >> 8, full[7] & 255].join(".") };
	}
	return { v6: full };
}

// Counter rows for one post: IPv4 address as is; IPv6 cut to its /64, plus a second row for its /48 (prefix "n48:").
// Each key is an HMAC-SHA256 keyed with the secret salt, so the raw address is never stored (R8).
async function senderRows(addr: Address, salt: string): Promise<{ sender: string; limit: number }[]> {
	const enc = new TextEncoder();
	const key = await crypto.subtle.importKey("raw", enc.encode(salt), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
	const mac = async (s: string) => [...new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");
	if ("v4" in addr) return [{ sender: await mac(addr.v4), limit: PER_SENDER_PER_HOUR }];
	const hex = addr.v6.map((g) => g.toString(16));
	return [
		{ sender: await mac(hex.slice(0, 4).join(":") + "::/64"), limit: PER_SENDER_PER_HOUR },
		{ sender: "n48:" + (await mac(hex.slice(0, 3).join(":") + "::/48")), limit: PER_NET48_PER_HOUR },
	];
}

// ---------- the endpoint ----------

class DbError extends Error {
	constructor(
		readonly stage: string,
		readonly cause: unknown,
	) {
		super(stage);
	}
}

async function db<T>(stage: string, run: () => Promise<T>): Promise<T> {
	try {
		return await run();
	} catch (e) {
		throw new DbError(stage, e);
	}
}

// D1 errors are all named "Error", and their message could echo submitted text, so only a fixed class is logged (R4).
const DB_ERROR_KINDS: [RegExp, string][] = [
	[/timeout|timed out/i, "timeout"],
	[/constraint/i, "constraint"],
	[/no such (table|column)|has no column|syntax error/i, "schema"],
	[/overloaded|too many requests|queued|busy|locked|connection lost/i, "overloaded"],
];
function dbErrorKind(e: unknown): string {
	const message = e instanceof Error ? e.message : typeof e === "string" ? e : "";
	for (const [pattern, kind] of DB_ERROR_KINDS) if (pattern.test(message)) return kind;
	return "other";
}
const logDbError = (e: DbError) => log("error", "db_error", { stage: e.stage, error: dbErrorKind(e.cause) });

// A post that was counted but not stored gives its tries back. Best effort: a failure here is logged and changes nothing else.
async function giveBack(env: Env, senders: string[], hour: number): Promise<void> {
	for (const sender of senders) {
		try {
			await db("undo_limit", () => env.DB.prepare("UPDATE rate_limits SET n = n - 1 WHERE sender = ? AND hour = ? AND n > 0").bind(sender, hour).run());
		} catch (e) {
			if (e instanceof DbError) logDbError(e);
			else log("error", "unexpected_error", { stage: "undo_limit" });
		}
	}
}

async function contactForm(req: Request, env: Env, now: number): Promise<Outcome> {
	const salt = env.CONTACT_SALT ?? "";
	if (salt.length < MIN_SALT) {
		log("error", "config_error", { reason: salt ? "salt_too_short" : "salt_missing" });
		return { status: 503, error: "unavailable" };
	}
	const secret = env.TURNSTILE_SECRET ?? "";
	if (!secret) {
		log("error", "config_error", { reason: "turnstile_secret_missing" });
		return { status: 503, error: "unavailable" };
	}
	// Only Cloudflare's own header is trusted for the address (plan KTD5).
	const ip = req.headers.get("cf-connecting-ip");
	if (!ip) {
		log("warn", "missing_client_ip");
		return { status: 500, error: "failed" };
	}
	const addr = parseAddress(ip);
	if (!addr) {
		log("warn", "invalid_client_ip");
		return { status: 500, error: "failed" };
	}

	let bytes: Uint8Array;
	try {
		bytes = await readCapped(req);
	} catch (e) {
		if (e instanceof TooLarge) return { status: 413, error: "too_large" };
		throw e;
	}
	const contentType = req.headers.get("content-type") ?? "";
	const fields = await parseFields(bytes, contentType, isJson(req));
	const input = validate(fields);
	if (typeof input === "string") return { status: 400, error: "invalid", field: input };

	// Before the counters, so a failed check never uses up a real visitor's tries.
	if (!(await isHuman(fields[TOKEN_FIELD], secret, ip))) {
		log("info", "turnstile_refused");
		return { status: 403, error: "check_failed" };
	}

	// Trap field filled: likely a bot, but stored (marked) like any other post so no real person is lost (plan KTD7, revised).
	const trapped = fields.hp_x.trim() !== "";
	if (trapped) log("info", "trap_filled");
	const ad = !trapped && looksLikeAd(input);
	if (ad) log("info", "ad_held");

	const hour = Math.floor(now / HOUR_MS);
	const raised: string[] = [];
	try {
		// Per-sender limits first, so posts over them never pay for the 24-hour count. Check and count in one atomic
		// statement per row; no row back means that limit is reached.
		for (const { sender, limit } of await senderRows(addr, salt)) {
			const counted = await db("sender_limit", () =>
				env.DB.prepare("INSERT INTO rate_limits (sender, hour, n) VALUES (?, ?, 1) ON CONFLICT (sender, hour) DO UPDATE SET n = n + 1 WHERE n < ? RETURNING n")
					.bind(sender, hour, limit)
					.first<{ n: number }>(),
			);
			if (!counted) {
				log("info", "sender_limited", { scope: sender.startsWith("n48:") ? "net48" : "sender" });
				await giveBack(env, raised, hour);
				return { status: 429, error: "rate_limited" };
			}
			raised.push(sender);
		}

		// Daily ceiling for the whole form: submissions stored in the last 24 hours.
		const since = new Date(now - 24 * HOUR_MS).toISOString();
		const day = await db("daily_count", () => env.DB.prepare("SELECT COUNT(*) AS n FROM submissions WHERE created_at > ?").bind(since).first<{ n: number }>());
		if ((day?.n ?? 0) >= DAILY_CEILING) {
			log("warn", "daily_ceiling_reached", { ceiling: DAILY_CEILING });
			await giveBack(env, raised, hour);
			return { status: 429, error: "rate_limited" };
		}

		await db("store", () =>
			env.DB.prepare("INSERT INTO submissions (created_at, name, email, message, trapped) VALUES (?, ?, ?, ?, ?)")
				.bind(new Date(now).toISOString(), input.name, input.email, input.message, trapped ? 1 : ad ? 2 : 0)
				.run(),
		);
		if (!trapped && !ad) await notify(env, input);
		return { status: 200 };
	} catch (e) {
		if (!(e instanceof DbError)) throw e;
		logDbError(e);
		await giveBack(env, raised, hour);
		return { status: 500, error: "failed" };
	}
}

const isJson = (req: Request) => (req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json");

// A browser post from another site: Origin differs from ours, or Sec-Fetch-Site says so. Neither header (curl,
// old browsers) passes.
function crossSite(req: Request): boolean {
	const origin = req.headers.get("origin");
	if (origin !== null && origin !== new URL(req.url).origin) return true;
	const site = req.headers.get("sec-fetch-site");
	return site !== null && site !== "same-origin" && site !== "none";
}

// `now` comes from the caller so tests can pin the time.
export async function handle(req: Request, env: Env, now: number): Promise<Response> {
	const path = new URL(req.url).pathname;
	// Anything outside /api/ that reaches the Worker gets the normal static answer, never the JSON shape (plan KTD2).
	if (!path.startsWith("/api/")) return env.ASSETS.fetch(req);
	if (path !== ROUTE) return json({ ok: false, error: "not_found" }, 404);
	if (req.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405, { allow: "POST" });
	const wantsJson = isJson(req);
	if (crossSite(req)) {
		log("warn", "cross_site_refused");
		return respond({ status: 403, error: "forbidden" }, wantsJson);
	}
	try {
		return respond(await contactForm(req, env, now), wantsJson);
	} catch (e) {
		// Not expected; still never lose a request silently, and never log its content.
		log("error", "unexpected_error", { error: e instanceof Error ? e.name : "unknown" });
		return respond({ status: 500, error: "failed" }, wantsJson);
	}
}

export default {
	fetch: (req: Request, env: Env) => handle(req, env, Date.now()),
} satisfies ExportedHandler<Env>;
