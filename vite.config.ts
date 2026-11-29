import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

// Declared here to avoid adding Node's type package for one variable
declare const process: { env: Record<string, string | undefined> };

// The prebuilt pages treat this as "today" until the browser supplies the real date. It is the
// day before the build in UTC, which is not after today in any time zone, so an edition that
// ended before it has ended for every visitor. ATLAS_BUILT_ON overrides it in tests.
const builtOn = process.env.ATLAS_BUILT_ON ?? new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);

export default defineConfig({
	plugins: [sveltekit()],
	define: { __BUILT_ON__: JSON.stringify(builtOn) }
});
