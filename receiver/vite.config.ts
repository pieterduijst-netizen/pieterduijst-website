import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite-plus";

// The page is built by the root project into ../dist (root `npm run build`). It is used as Vite's public folder,
// so `cf dev` serves it and `cf build` copies it into this project's output as the Worker's static assets.
export default defineConfig({
	publicDir: "../dist",
	plugins: [cloudflare()],
	fmt: { useTabs: true },
	lint: { options: { typeAware: true, typeCheck: true } },
});
