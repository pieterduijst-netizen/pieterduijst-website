// Tests for the contact receiver against a real local D1 (plan U1). One named test per scenario in the plan.
import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import schema from "../migrations/0001_contact.sql?raw";
import worker, { DAILY_CEILING, handle, looksLikeAd } from "../src/worker.ts";

const db = (env as unknown as { DB: D1Database }).DB;
const SALT = "test-salt-for-the-contact-receiver-0123456789";
const OTHER_SALT = "another-salt-for-the-contact-receiver-9876543";
// 2026-12-18 10:15 UTC. Limit scenarios run with this pinned time.
const NOW = Date.UTC(2026, 11, 18, 10, 15);
const HOUR = 3_600_000;
const IP = "203.0.113.7";

const assets = { fetch: vi.fn(async () => new Response("<!doctype html><p>static</p>", { status: 404, headers: { "content-type": "text/html" } })) };
const testEnv = (extra: Record<string, unknown> = {}) => ({ DB: db, CONTACT_SALT: SALT, TURNSTILE_SECRET: "test-secret", ASSETS: assets, ...extra });

const valid = { name: "Anna", email: "anna@example.com", message: "I would like to talk.", "cf-turnstile-response": "good" };

// Stand-in for Cloudflare's siteverify: only the token "good" passes.
let verdict: Record<string, unknown> = {};
const siteverify = async (_url: unknown, init?: RequestInit) => {
	const token = new URLSearchParams(String(init?.body)).get("response");
	return Response.json({ success: token === "good", action: "contact", hostname: "pieterduijst.com", ...verdict });
};

type Opts = { json?: boolean; ip?: string | null; env?: unknown; now?: number; method?: string; path?: string; headers?: Record<string, string>; raw?: BodyInit };

async function send(fields: Record<string, unknown> = valid, o: Opts = {}) {
	fields = { "cf-turnstile-response": "good", ...fields };
	const headers: Record<string, string> = { ...o.headers };
	const json = o.json ?? true;
	headers["content-type"] = json ? "application/json" : "application/x-www-form-urlencoded";
	const ip = o.ip === undefined ? IP : o.ip;
	if (ip) headers["cf-connecting-ip"] = ip;
	const method = o.method ?? "POST";
	let body: BodyInit | undefined;
	if (method === "POST") {
		body = o.raw ?? (json ? JSON.stringify(fields) : new URLSearchParams(fields as Record<string, string>).toString());
	}
	const req = new Request(`http://localhost${o.path ?? "/api/contact"}`, { method, headers, body });
	const res = await handle(req, (o.env ?? testEnv()) as never, o.now ?? NOW);
	const text = await res.text();
	let data: any = null;
	try {
		data = JSON.parse(text);
	} catch {}
	return { status: res.status, type: res.headers.get("content-type") ?? "", text, data };
}

const count = async (table: string) => (await db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<{ n: number }>())!.n;
const rows = async () => (await db.prepare("SELECT * FROM submissions ORDER BY id").all<Record<string, unknown>>()).results;

// A D1 stand-in that throws on every statement whose SQL matches `failOn`, and passes the rest to the real database.
function brokenDb(failOn: RegExp, message = `D1_ERROR: constraint failed for ${valid.name} ${valid.email} ${valid.message}`) {
	const fail = () => {
		const e = new Error(message);
		throw e;
	};
	return {
		prepare(sql: string) {
			if (failOn.test(sql)) {
				const stmt = { bind: () => stmt, run: fail, first: fail, all: fail, raw: fail };
				return stmt;
			}
			return db.prepare(sql);
		},
		batch: fail,
	};
}

beforeEach(async () => {
	verdict = {};
	vi.spyOn(globalThis, "fetch").mockImplementation(siteverify as never);
	const statements = schema
		.split(";")
		.map((s) => s.replace(/--.*$/gm, "").trim())
		.filter(Boolean)
		.map((s) => s.replace(/^CREATE (TABLE|INDEX) /, "CREATE $1 IF NOT EXISTS "));
	await db.batch(statements.map((s) => db.prepare(s)));
	await db.batch(["submissions", "rate_limits"].map((t) => db.prepare(`DELETE FROM ${t}`)));
	assets.fetch.mockClear();
});

afterEach(() => vi.restoreAllMocks());

describe("storing", () => {
	it("a valid form post stores one row with name, email, message and time, and returns the confirmation", async () => {
		const r = await send(valid, { json: false });
		expect(r.status).toBe(200);
		expect(r.text).toContain("Thank you");
		const stored = await rows();
		expect(stored).toHaveLength(1);
		expect(stored[0]).toMatchObject({ name: "Anna", email: "anna@example.com", message: "I would like to talk.", created_at: new Date(NOW).toISOString() });
	});

	it("a valid JSON post from the page script returns JSON success", async () => {
		const r = await send(valid);
		expect(r.status).toBe(200);
		expect(r.type).toContain("application/json");
		expect(r.data).toEqual({ ok: true });
		expect(await count("submissions")).toBe(1);
	});

	it("an empty message is accepted", async () => {
		const r = await send({ name: "Anna", email: "anna@example.com", message: "" });
		expect(r.data).toEqual({ ok: true });
		expect((await rows())[0].message).toBe("");
	});

	it("text with quotes and SQL fragments is stored exactly as typed and the tables still exist", async () => {
		const name = `O'Brien "Bob"`;
		const message = `'); DROP TABLE submissions;-- 100% 🙂 \\ ?1`;
		expect((await send({ name, email: "o'brien@example.com", message })).data).toEqual({ ok: true });
		const stored = await rows();
		expect(stored[0]).toMatchObject({ name, email: "o'brien@example.com", message });
		expect(await count("submissions")).toBe(1);
		expect(await count("rate_limits")).toBe(1);
	});
});

describe("plain browser posts get HTML pages", () => {
	it("a plain form post returns an HTML confirmation page with a link back, served as text/html; charset=utf-8", async () => {
		const r = await send(valid, { json: false });
		expect(r.status).toBe(200);
		expect(r.type).toBe("text/html; charset=utf-8");
		expect(r.text).toMatch(/<a href="\/#booking">/);
		expect(r.data).toBeNull();
	});

	it("failed plain posts get HTML pages: 400 with the field message, 429 with try-later and TikTok, 500 with not-sent and TikTok, each with a link back", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		vi.spyOn(console, "info").mockImplementation(() => {});
		const bad = await send({ ...valid, email: "nope" }, { json: false });
		expect(bad.status).toBe(400);
		expect(bad.type).toBe("text/html; charset=utf-8");
		expect(bad.text).toContain("email");
		expect(bad.text).toContain('href="/#booking"');

		for (let i = 0; i < 3; i++) await send(valid, { json: false });
		const limited = await send(valid, { json: false });
		expect(limited.status).toBe(429);
		expect(limited.type).toBe("text/html; charset=utf-8");
		expect(limited.text).toMatch(/try again later/i);
		expect(limited.text).toContain("https://www.tiktok.com/@pduijst");
		expect(limited.text).toContain('href="/#booking"');

		const failed = await send(valid, { json: false, ip: "198.51.100.1", env: testEnv({ DB: brokenDb(/INSERT INTO submissions/) }) });
		expect(failed.status).toBe(500);
		expect(failed.type).toBe("text/html; charset=utf-8");
		expect(failed.text).toMatch(/did not go through/i);
		expect(failed.text).toContain("https://www.tiktok.com/@pduijst");
		expect(failed.text).toContain('href="/#booking"');
	});

	it("a name containing <script> never appears in any response body, HTML or JSON, including the 429, 500 and 503 pages", async () => {
		vi.spyOn(console, "info").mockImplementation(() => {});
		vi.spyOn(console, "error").mockImplementation(() => {});
		const name = "<script>alert(1)</script>";
		const bodies = [
			(await send({ ...valid, name })).text,
			(await send({ ...valid, name }, { json: false })).text,
			(await send({ ...valid, name, email: "bad" })).text,
			(await send({ ...valid, name, email: "bad" }, { json: false })).text,
			(await send({ ...valid, name, hp_x: "x" }, { json: false })).text,
		];
		const limited = await send({ ...valid, name }, { json: false });
		expect(limited.status).toBe(429);
		const failed = await send({ ...valid, name }, { json: false, ip: "198.51.100.1", env: testEnv({ DB: brokenDb(/INSERT INTO submissions/) }) });
		expect(failed.status).toBe(500);
		const unavailable = await send({ ...valid, name }, { json: false, env: testEnv({ CONTACT_SALT: undefined }) });
		expect(unavailable.status).toBe(503);
		bodies.push(limited.text, failed.text, unavailable.text);
		for (const b of bodies) {
			expect(b).not.toContain("<script>");
			expect(b).not.toContain("alert(1)");
		}
	});
});

describe("validation", () => {
	const cases: [string, Record<string, unknown>, string][] = [
		["missing name", { ...valid, name: "   " }, "name"],
		["malformed email", { ...valid, email: "anna@" }, "email"],
		["name over 100", { ...valid, name: "a".repeat(101) }, "name"],
		["message over 1000", { ...valid, message: "m".repeat(1001) }, "message"],
	];
	for (const [what, fields, field] of cases) {
		it(`${what} returns 400 naming the field and stores nothing`, async () => {
			const r = await send(fields);
			expect(r.status).toBe(400);
			expect(r.data).toEqual({ ok: false, error: "invalid", field });
			expect(await count("submissions")).toBe(0);
		});
	}

	it("a body over 16 KB is refused without being read into the database", async () => {
		const big = { ...valid, message: "x".repeat(17 * 1024) };
		const r = await send(big);
		expect(r.status).toBe(413);
		expect(r.data).toEqual({ ok: false, error: "too_large" });
		expect(await count("submissions")).toBe(0);
		expect(await count("rate_limits")).toBe(0);
	});

	it("a streamed body over the cap without a length header is refused before it is fully read", async () => {
		const CHUNK = 1024;
		const TOTAL = 256 * CHUNK;
		let pulled = 0;
		const stream = new ReadableStream<Uint8Array>(
			{
				pull(c) {
					if (pulled >= TOTAL) return c.close();
					pulled += CHUNK;
					c.enqueue(new Uint8Array(CHUNK).fill(0x78));
				},
			},
			{ highWaterMark: 0 },
		);
		const r = await send(valid, { raw: stream });
		expect(r.status).toBe(413);
		expect(r.data).toEqual({ ok: false, error: "too_large" });
		expect(pulled).toBeGreaterThan(16 * 1024);
		expect(pulled).toBeLessThan(TOTAL / 2);
		expect(await count("submissions")).toBe(0);
		expect(await count("rate_limits")).toBe(0);
	});

	it("a body of 15 KB is read (the cap is no longer 10 KB)", async () => {
		const r = await send({ ...valid, pad: "p".repeat(15 * 1024) });
		expect(r.data).toEqual({ ok: true });
	});

	const controls: [string, Record<string, unknown>, string][] = [
		["a NUL in the name", { ...valid, name: "An\u0000na" }, "name"],
		["a newline in the name", { ...valid, name: "An\nna" }, "name"],
		["a tab in the name", { ...valid, name: "An\tna" }, "name"],
		["a C1 control in the name", { ...valid, name: "An\u0085na" }, "name"],
		["a bidi override in the name", { ...valid, name: "An\u202Ena" }, "name"],
		["a bidi isolate in the message", { ...valid, message: "hello \u2066x\u2069" }, "message"],
		["a right-to-left mark in the message", { ...valid, message: "hello \u200F" }, "message"],
		["a bell character in the message", { ...valid, message: "ding\u0007" }, "message"],
		["a lone carriage return in the message", { ...valid, message: "a\rb" }, "message"],
		["a control character in the email", { ...valid, email: "anna\u0001@example.com" }, "email"],
		["a left-to-right mark in the email", { ...valid, email: "anna\u200E@example.com" }, "email"],
	];
	for (const [what, fields, field] of controls) {
		it(`${what} returns 400 naming the field and stores nothing`, async () => {
			const r = await send(fields);
			expect(r.status).toBe(400);
			expect(r.data).toEqual({ ok: false, error: "invalid", field });
			expect(await count("submissions")).toBe(0);
		});
	}

	it("the email refuses any of <>()[]\\,;:\" and whitespace", async () => {
		const bad = ["a<b", "a>b", "a(b", "a)b", "a[b", "a]b", "a\\b", "a,b", "a;b", "a:b", 'a"b', "a b", "a\u00A0b"].map((l) => `${l}@example.com`);
		for (const email of bad) expect((await send({ ...valid, email })).data, email).toEqual({ ok: false, error: "invalid", field: "email" });
		expect(await count("submissions")).toBe(0);
	});

	it("newlines and tabs are allowed in the message, and CRLF is stored as LF and counted once", async () => {
		// 600 CRLF pairs are 1200 characters as sent, but 600 after normalising.
		const message = "Hi\tthere\r\n" + "\r\n".repeat(600) + "end";
		const r = await send({ ...valid, message });
		expect(r.data).toEqual({ ok: true });
		expect((await rows())[0].message).toBe("Hi\tthere\n" + "\n".repeat(600) + "end");
		const form = await send({ ...valid, message: "line one\r\nline two" }, { json: false, ip: "198.51.100.4" });
		expect(form.status).toBe(200);
		expect((await rows())[1].message).toBe("line one\nline two");
	});
});

describe("spam limits", () => {
	it("a filled trap field (hp_x) is stored with trapped = 1, goes through the limits and gets the normal confirmation", async () => {
		const info = vi.spyOn(console, "info").mockImplementation(() => {});
		const r = await send({ ...valid, hp_x: "http://spam.example" });
		expect(r.data).toEqual({ ok: true });
		const html = await send({ ...valid, hp_x: "x" }, { json: false });
		expect(html.status).toBe(200);
		expect(html.text).toContain("Thank you");
		await send(valid);
		const stored = await rows();
		expect(stored.map((row) => row.trapped)).toEqual([1, 1, 0]);
		expect(stored[0]).toMatchObject({ name: "Anna", email: "anna@example.com", message: "I would like to talk." });
		// Same per-sender limit as everyone else.
		expect((await send({ ...valid, hp_x: "x" })).status).toBe(429);
		for (const call of info.mock.calls) expect(String(call[0])).not.toContain("Anna");
	});

	it("the old trap field name website is ignored: the post is stored with trapped = 0", async () => {
		expect((await send({ ...valid, website: "x" })).data).toEqual({ ok: true });
		expect((await rows())[0].trapped).toBe(0);
	});

	it("the fourth post from one sender within an hour returns 429 and stores nothing; another sender still succeeds", async () => {
		vi.spyOn(console, "info").mockImplementation(() => {});
		for (let i = 0; i < 3; i++) expect((await send(valid)).data).toEqual({ ok: true });
		const fourth = await send(valid);
		expect(fourth.status).toBe(429);
		expect(fourth.data).toEqual({ ok: false, error: "rate_limited" });
		expect(await count("submissions")).toBe(3);
		expect((await send(valid, { ip: "198.51.100.9" })).data).toEqual({ ok: true });
	});

	it("limits use a pinned time: a post in the next clock hour succeeds again", async () => {
		vi.spyOn(console, "info").mockImplementation(() => {});
		for (let i = 0; i < 3; i++) await send(valid);
		expect((await send(valid, { now: NOW + 44 * 60_000 })).status).toBe(429); // 10:59, same hour
		expect((await send(valid, { now: NOW + 45 * 60_000 })).data).toEqual({ ok: true }); // 11:00
	});

	it("two IPv6 addresses in the same /64 share one limit; two in different /64 do not", async () => {
		vi.spyOn(console, "info").mockImplementation(() => {});
		await send(valid, { ip: "2001:db8:1:2::1" });
		await send(valid, { ip: "2001:0db8:0001:0002:aaaa::5" });
		await send(valid, { ip: "2001:db8:1:2:ffff:ffff:ffff:ffff" });
		expect((await send(valid, { ip: "2001:DB8:1:2::9" })).status).toBe(429);
		expect((await send(valid, { ip: "2001:db8:1:3::1" })).data).toEqual({ ok: true });
	});

	it("eleven posts from different /64 networks inside one IPv6 /48: the 11th returns 429 and stores nothing", async () => {
		vi.spyOn(console, "info").mockImplementation(() => {});
		for (let i = 0; i < 10; i++) expect((await send(valid, { ip: `2001:db8:1:${(i + 1).toString(16)}::1` })).data).toEqual({ ok: true });
		const eleventh = await send(valid, { ip: "2001:db8:1:ff::1" });
		expect(eleventh.status).toBe(429);
		expect(eleventh.data).toEqual({ ok: false, error: "rate_limited" });
		expect(await count("submissions")).toBe(10);
		// Another /48 is not affected.
		expect((await send(valid, { ip: "2001:db8:2::1" })).data).toEqual({ ok: true });
		const n48 = await db.prepare("SELECT COUNT(*) AS n FROM rate_limits WHERE sender LIKE 'n48:%'").first<{ n: number }>();
		expect(n48!.n).toBe(2);
		// The refused post's own /64 counter was given back.
		const back = await db.prepare("SELECT COUNT(*) AS n FROM rate_limits WHERE n = 0").first<{ n: number }>();
		expect(back!.n).toBe(1);
	});

	it("IPv4 senders get no /48 row", async () => {
		await send(valid);
		expect(await count("rate_limits")).toBe(1);
	});

	it("an IPv4-mapped IPv6 address (::ffff:a.b.c.d) shares the limit of the plain IPv4 address", async () => {
		vi.spyOn(console, "info").mockImplementation(() => {});
		await send(valid, { ip: IP });
		await send(valid, { ip: `::ffff:${IP}` });
		await send(valid, { ip: "::FFFF:cb00:7107" });
		expect((await send(valid, { ip: IP })).status).toBe(429);
		expect(await count("rate_limits")).toBe(1);
	});

	for (const bad of ["not-an-ip", "300.1.1.1", "1.2.3", "2001:db8::1::2", "2001:db8:1:2:3:4:5:6:7", "12345::1", "1.2.3.4:80", "fe80::1%eth0"]) {
		it(`an unparseable CF-Connecting-IP (${bad}) is refused like a missing one, logged without the address`, async () => {
			const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
			const r = await send(valid, { ip: bad });
			expect(r.status).toBe(500);
			expect(r.data).toEqual({ ok: false, error: "failed" });
			expect(await count("submissions")).toBe(0);
			expect(await count("rate_limits")).toBe(0);
			expect(warn).toHaveBeenCalledOnce();
			const line = warn.mock.calls[0].map(String).join(" ");
			expect(JSON.parse(line)).toEqual({ event: "invalid_client_ip", route: "/api/contact" });
		});
	}

	it("a spoofed X-Forwarded-For does not change the sender key", async () => {
		vi.spyOn(console, "info").mockImplementation(() => {});
		for (let i = 0; i < 3; i++) await send(valid, { headers: { "x-forwarded-for": `10.0.0.${i}`, "x-real-ip": `10.1.0.${i}` } });
		expect((await send(valid, { headers: { "x-forwarded-for": "10.9.9.9" } })).status).toBe(429);
		expect(await count("rate_limits")).toBe(1);
	});

	it("a request without CF-Connecting-IP is refused, stores nothing and logs one line", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const r = await send(valid, { ip: null, headers: { "x-forwarded-for": IP } });
		expect(r.status).toBe(500);
		expect(r.data).toEqual({ ok: false, error: "failed" });
		expect(await count("submissions")).toBe(0);
		expect(await count("rate_limits")).toBe(0);
		expect(warn).toHaveBeenCalledOnce();
		expect(JSON.parse(String(warn.mock.calls[0][0]))).toEqual({ event: "missing_client_ip", route: "/api/contact" });
	});

	it("with 200 rows stored in the last 24 hours the next post returns 429", async () => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
		const stmt = db.prepare("INSERT INTO submissions (created_at, name, email, message) VALUES (?, 'x', 'x@example.com', '')");
		// 200 rows inside the last 24 hours, plus one older row that must not count.
		const times = Array.from({ length: DAILY_CEILING }, (_, i) => new Date(NOW - 23 * HOUR - i * 1000).toISOString());
		await db.batch([...times, new Date(NOW - 25 * HOUR).toISOString()].map((t) => stmt.bind(t)));
		const r = await send(valid);
		expect(r.status).toBe(429);
		expect(r.data).toEqual({ ok: false, error: "rate_limited" });
		expect(await count("submissions")).toBe(DAILY_CEILING + 1);
		// The refused post did not use up a try.
		expect((await db.prepare("SELECT n FROM rate_limits").first<{ n: number }>())!.n).toBe(0);
	});

	it("a sender already over the limit is refused before the 24-hour count runs", async () => {
		vi.spyOn(console, "info").mockImplementation(() => {});
		const error = vi.spyOn(console, "error").mockImplementation(() => {});
		for (let i = 0; i < 3; i++) await send(valid);
		// The count would throw; a 429 (not a 500) shows it never ran.
		const r = await send(valid, { env: testEnv({ DB: brokenDb(/COUNT/) }) });
		expect(r.status).toBe(429);
		expect(error).not.toHaveBeenCalled();
	});

	it("the 201st post in 24 hours logs exactly one warning without personal data", async () => {
		vi.spyOn(console, "info").mockImplementation(() => {});
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const stmt = db.prepare("INSERT INTO submissions (created_at, name, email, message) VALUES (?, 'x', 'x@example.com', '')");
		await db.batch(Array.from({ length: DAILY_CEILING - 1 }, (_, i) => stmt.bind(new Date(NOW - i * 1000).toISOString())));
		expect((await send(valid)).data).toEqual({ ok: true }); // the 200th
		expect(warn).not.toHaveBeenCalled();
		expect((await send(valid, { ip: "198.51.100.3" })).status).toBe(429); // the 201st
		expect(warn).toHaveBeenCalledOnce();
		const line = warn.mock.calls[0].map(String).join(" ");
		for (const secret of ["Anna", "anna@example.com", "I would like", IP, "198.51.100.3"]) expect(line).not.toContain(secret);
	});

	it("the stored sender key is not the address, and differs when the salt differs", async () => {
		await send(valid);
		await send(valid, { env: testEnv({ CONTACT_SALT: OTHER_SALT }) });
		const keys = (await db.prepare("SELECT sender FROM rate_limits").all<{ sender: string }>()).results.map((r) => r.sender);
		expect(keys).toHaveLength(2);
		expect(keys[0]).not.toBe(keys[1]);
		for (const k of keys) {
			expect(k).not.toContain(IP);
			expect(k).not.toContain("203");
		}
	});
});

describe("configuration and database failures", () => {
	for (const [what, salt] of [
		["missing", undefined],
		["under 32 characters", "short-salt-31-characters-long.."],
	] as const) {
		it(`with the salt ${what}: 503, nothing stored, exactly one configuration error logged`, async () => {
			const error = vi.spyOn(console, "error").mockImplementation(() => {});
			const r = await send(valid, { env: { DB: db, ASSETS: assets, CONTACT_SALT: salt } });
			expect(r.status).toBe(503);
			expect(r.data).toEqual({ ok: false, error: "unavailable" });
			const html = await send(valid, { json: false, env: { DB: db, ASSETS: assets, CONTACT_SALT: salt } });
			expect(html.status).toBe(503);
			expect(html.text).toMatch(/did not go through/i);
			expect(await count("submissions")).toBe(0);
			expect(await count("rate_limits")).toBe(0);
			expect(error).toHaveBeenCalledTimes(2); // one per request
			expect(String(error.mock.calls[0][0])).toContain("config");
		});
	}

	for (const [what, failOn] of [
		["on write", /INSERT INTO submissions/],
		["on the limit check", /rate_limits/],
		["on the daily ceiling count", /COUNT/],
	] as const) {
		it(`a database that throws ${what}: 500 with the failure shape and exactly one error line without personal data`, async () => {
			const error = vi.spyOn(console, "error").mockImplementation(() => {});
			const r = await send(valid, { env: testEnv({ DB: brokenDb(failOn) }) });
			expect(r.status).toBe(500);
			expect(r.data).toEqual({ ok: false, error: "failed" });
			expect(error).toHaveBeenCalledOnce();
			const line = error.mock.calls[0].map(String).join(" ");
			expect(line).toContain("db_error");
			for (const secret of ["Anna", "anna@example.com", "I would like", IP, "D1_ERROR", "failed for"]) expect(line).not.toContain(secret);
			expect(JSON.parse(line).error).toBe("constraint");
		});
	}

	for (const [message, kind] of [
		["D1 DB storage operation exceeded timeout which caused object to be reset.", "timeout"],
		["D1_ERROR: no such table: submissions: SQLITE_ERROR", "schema"],
		["D1_ERROR: D1 DB is overloaded. Requests queued for too long.", "overloaded"],
		["something odd about Anna", "other"],
	] as const) {
		it(`a database error is logged as the fixed class "${kind}", never its message`, async () => {
			const error = vi.spyOn(console, "error").mockImplementation(() => {});
			const r = await send(valid, { env: testEnv({ DB: brokenDb(/INSERT INTO submissions/, message) }) });
			expect(r.status).toBe(500);
			expect(error).toHaveBeenCalledOnce();
			expect(JSON.parse(String(error.mock.calls[0][0]))).toEqual({ event: "db_error", route: "/api/contact", stage: "store", error: kind });
		});
	}

	it("a failed save gives the try back: three later posts from the same sender still succeed", async () => {
		vi.spyOn(console, "info").mockImplementation(() => {});
		vi.spyOn(console, "error").mockImplementation(() => {});
		const broken = testEnv({ DB: brokenDb(/INSERT INTO submissions/) });
		for (let i = 0; i < 3; i++) expect((await send(valid, { env: broken })).status).toBe(500);
		expect((await db.prepare("SELECT n FROM rate_limits").first<{ n: number }>())!.n).toBe(0);
		for (let i = 0; i < 3; i++) expect((await send(valid)).data).toEqual({ ok: true });
		expect((await send(valid)).status).toBe(429);
	});

	it("a failed save from IPv6 gives back both the /64 and the /48 counter", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		await send(valid, { ip: "2001:db8:5:1::1", env: testEnv({ DB: brokenDb(/INSERT INTO submissions/) }) });
		const ns = (await db.prepare("SELECT n FROM rate_limits").all<{ n: number }>()).results.map((r) => r.n);
		expect(ns).toEqual([0, 0]);
	});

	it("if giving the try back also fails, the answer is still the normal failure and both errors are logged", async () => {
		const error = vi.spyOn(console, "error").mockImplementation(() => {});
		const r = await send(valid, { env: testEnv({ DB: brokenDb(/INSERT INTO submissions|UPDATE rate_limits/) }) });
		expect(r.status).toBe(500);
		expect(r.data).toEqual({ ok: false, error: "failed" });
		const lines = error.mock.calls.map((c) => JSON.parse(String(c[0])));
		expect(lines.map((l) => l.stage).sort()).toEqual(["store", "undo_limit"]);
		for (const c of error.mock.calls) expect(String(c[0])).not.toContain("Anna");
	});
});

describe("cross-site posts", () => {
	it("a post with a foreign Origin is refused with 403 and stores nothing", async () => {
		const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
		const r = await send(valid, { headers: { origin: "https://evil.example" } });
		expect(r.status).toBe(403);
		expect(r.data).toEqual({ ok: false, error: "forbidden" });
		const html = await send(valid, { json: false, headers: { origin: "https://evil.example" } });
		expect(html.status).toBe(403);
		expect(html.type).toBe("text/html; charset=utf-8");
		expect(html.text).toMatch(/did not go through/i);
		expect(html.text).not.toContain("evil");
		expect(await count("submissions")).toBe(0);
		expect(await count("rate_limits")).toBe(0);
		expect(warn).toHaveBeenCalledTimes(2);
		for (const c of warn.mock.calls) expect(JSON.parse(String(c[0]))).toEqual({ event: "cross_site_refused", route: "/api/contact" });
	});

	it("a post with the same Origin is accepted", async () => {
		const r = await send(valid, { headers: { origin: "http://localhost", "sec-fetch-site": "same-origin" } });
		expect(r.data).toEqual({ ok: true });
		expect(await count("submissions")).toBe(1);
	});

	it("Sec-Fetch-Site: cross-site is refused, also without an Origin header; same-site too; none passes", async () => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
		expect((await send(valid, { headers: { "sec-fetch-site": "cross-site" } })).status).toBe(403);
		expect((await send(valid, { headers: { "sec-fetch-site": "same-site" } })).status).toBe(403);
		expect((await send(valid, { headers: { "sec-fetch-site": "none" } })).data).toEqual({ ok: true });
		expect(await count("submissions")).toBe(1);
	});
});

describe("routing", () => {
	it("GET on the endpoint returns 405", async () => {
		const r = await send(valid, { method: "GET" });
		expect(r.status).toBe(405);
		expect(r.data).toEqual({ ok: false, error: "method_not_allowed" });
	});

	it("an unknown path under /api/ returns a JSON 404", async () => {
		const r = await send(valid, { path: "/api/nope" });
		expect(r.status).toBe(404);
		expect(r.data).toEqual({ ok: false, error: "not_found" });
	});

	it("GET on an unknown address outside /api/ is passed to the assets binding and does not return the JSON shape", async () => {
		const res = await worker.fetch(new Request("http://localhost/no-such-page"), testEnv() as never);
		expect(assets.fetch).toHaveBeenCalledOnce();
		expect(res.status).toBe(404);
		const text = await res.text();
		expect(text).toContain("static");
		expect(text).not.toContain('"ok"');
	});

	it("JSON and HTML answers forbid framing and sniffing", async () => {
		for (const json of [true, false]) {
			const req = new Request("http://localhost/api/contact", {
				method: "POST",
				headers: { "content-type": json ? "application/json" : "application/x-www-form-urlencoded", "cf-connecting-ip": IP },
				body: json ? JSON.stringify(valid) : new URLSearchParams(valid).toString(),
			});
			const res = await handle(req, testEnv() as never, NOW);
			expect(res.headers.get("x-content-type-options")).toBe("nosniff");
			expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
		}
		const res = await handle(new Request("http://localhost/api/nope"), testEnv() as never, NOW);
		expect(res.status).toBe(404);
		expect(res.headers.get("x-content-type-options")).toBe("nosniff");
		expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
	});

	it("no module-level mutable state: two requests in a row give results that depend only on the database", async () => {
		vi.spyOn(console, "info").mockImplementation(() => {});
		for (let i = 0; i < 3; i++) await send(valid);
		expect((await send(valid)).status).toBe(429);
		await db.prepare("DELETE FROM rate_limits").run();
		expect((await send(valid)).data).toEqual({ ok: true });
		expect((await send(valid)).data).toEqual({ ok: true });
		await db.prepare("DELETE FROM submissions").run();
		await db.prepare("UPDATE rate_limits SET n = 3").run();
		expect((await send(valid)).status).toBe(429);
	});
});

describe("mail to Pieter", () => {
	it("a stored message sends one mail to Pieter with the visitor as reply-to; a trapped post sends none", async () => {
		const mail = { send: vi.fn(async () => ({ messageId: "m1" })) };
		expect((await send(valid, { env: testEnv({ MAIL: mail }) })).status).toBe(200);
		expect(mail.send).toHaveBeenCalledTimes(1);
		const msg = (mail.send.mock.calls[0] as unknown as [Record<string, any>])[0];
		expect(msg.to).toBe("pieterduijst@gmail.com");
		expect(msg.replyTo).toBe(valid.email);
		expect(msg.from.email).toBe("website@pieterduijst.com");
		expect(msg.subject).toContain(valid.name);
		expect(msg.text).toContain(valid.message);
		await send({ ...valid, hp_x: "x" }, { env: testEnv({ MAIL: mail }), ip: "198.51.100.9" });
		expect(mail.send).toHaveBeenCalledTimes(1);
	});

	it("a failing mail still stores the message and thanks the visitor", async () => {
		const mail = { send: vi.fn(async () => { throw Object.assign(new Error("nope"), { code: "E_X" }); }) };
		const r = await send(valid, { env: testEnv({ MAIL: mail }) });
		expect(r.status).toBe(200);
		const { results } = await db.prepare("SELECT count(*) AS n FROM submissions").all<{ n: number }>();
		expect(results[0].n).toBe(1);
	});
});

describe("Turnstile and the ad filter", () => {
	const mail = () => ({ send: vi.fn(async () => ({})) });

	it("a missing, wrong, foreign or other-form token is refused; nothing is stored, mailed or counted", async () => {
		const MAIL = mail();
		for (const [token, v] of [["", {}], ["bad", {}], ["x".repeat(2049), {}], ["good", { hostname: "evil.example" }], ["good", { action: "login" }]] as const) {
			verdict = v;
			const r = await send({ ...valid, "cf-turnstile-response": token }, { env: testEnv({ MAIL }) });
			expect(r.status).toBe(403);
			expect(r.data).toEqual({ ok: false, error: "check_failed" });
		}
		expect(await count("submissions")).toBe(0);
		expect(await count("rate_limits")).toBe(0);
		expect(MAIL.send).not.toHaveBeenCalled();
	});

	it("no answer from Cloudflare refuses the post, and a missing secret gives 503", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
		expect((await send()).data.error).toBe("check_failed");
		expect((await send(valid, { env: testEnv({ TURNSTILE_SECRET: undefined }) })).status).toBe(503);
		expect(await count("submissions")).toBe(0);
	});

	it("a plain post without the check gets a page with TikTok", async () => {
		const r = await send({ ...valid, "cf-turnstile-response": "" }, { json: false });
		expect(r.status).toBe(403);
		expect(r.text).toContain("you are human");
		expect(r.text).toContain("tiktok.com");
	});

	it("an ordinary message is mailed; an ad is stored with trapped = 2, not mailed, and the sender sees success", async () => {
		const MAIL = mail();
		await send(valid, { env: testEnv({ MAIL }) });
		expect(MAIL.send).toHaveBeenCalledOnce();
		const r = await send({ ...valid, message: "Look at https://example.com" }, { env: testEnv({ MAIL }) });
		expect(r.data).toEqual({ ok: true });
		expect(MAIL.send).toHaveBeenCalledOnce();
		expect((await rows()).map((x) => x.trapped)).toEqual([0, 2]);
	});

	it("tells ads from people", () => {
		const ad = (message: string, name = "Anna") => looksLikeAd({ name, message });
		for (const m of ["<a href=x>y</a>", "see www.example.com", "We offer customized SEO services", "Are you looking for more traffic right now?", "1xbet welcome", "best online casino"]) expect(ad(m), m).toBe(true);
		for (const m of ["", "I lost my savings at the casino and gambling took over my life.", "I run an SEO company and feel empty.", "Saw pieterduijst.com on TikTok. What is the price?", "I need more time for my family.", "Ik wil graag een gesprek."]) expect(ad(m), m).toBe(false);
	});
});
