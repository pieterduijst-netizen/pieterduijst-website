// Contact form receiver for the Pieter Duijst site: one Worker with D1 that also serves the built page.
// Static files come from the root build output (../dist) through Vite's publicDir (see vite.config.ts).
// The Worker runs first only for /api/*; everything else is answered by the static assets.
// Local only so far: the D1 database and the salt secret are not created on Cloudflare yet.
// Confirmed 2026-12-18 (cf 1.1.0): `cf dev` answers / with ../dist/index.html, and `cf build` copies ../dist into
// .cloudflare/output/v1/workers/default/assets. The per-sender counter's INSERT ... ON CONFLICT DO UPDATE ... WHERE ... RETURNING
// works on local D1 (test/contact.test.ts). `cf d1 migrations apply --local` needs a database UUID, which the local copy does not have;
// apply migrations locally through the Local Explorer route /cdn-cgi/local/explorer/api/d1/database/DB-pieter-receiver/raw while `npm run dev` runs.
import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/worker.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "pieter-receiver",
		compatibilityDate: "2026-12-01",
		entrypoint,
		// Unlike sentral/, the site is public: keep the workers.dev address, but no preview/version addresses (plan KTD14).
		workersDev: true,
		previewUrls: false,
		env: {
			// Submissions and the per-sender counter. Local copy only; the database on Cloudflare is not created yet.
			DB: bindings.d1({ name: "pieter-receiver", id: "faa5a3e5-430f-4873-bb8e-8004b5219e88", dev: { remote: false } }),
			// Salt for hashing the sender address (plan KTD5, KTD10). Locally read from .dev.vars; on Cloudflare a secret.
			CONTACT_SALT: bindings.secret(),
			// Secret of the Turnstile widget "pieterduijst.com contact form"; its public site key is in content/content.json.
			TURNSTILE_SECRET: bindings.secret(),
			// The built page, so requests outside /api/ that reach the Worker get the normal static answer (plan KTD2).
			ASSETS: bindings.assets(),
			// Mail to Pieter for each new form message; can only send to his verified Gmail address.
			MAIL: bindings.sendEmail({ destinationAddress: "pieterduijst@gmail.com" }),
		},
		assets: { runWorkerFirst: ["/api/*"] },
		// Logging on so database errors are noticed (R4); invocation logs and traces off so request details
		// (full URLs, user agents) are not recorded.
		observability: { enabled: true, logs: { enabled: true, invocationLogs: false }, traces: { enabled: false } },
	},
});
