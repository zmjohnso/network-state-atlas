// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	/** YYYY-MM-DD, set in vite.config.ts */
	const __BUILT_ON__: string;

	/** Present once the Umami script has loaded */
	interface Window {
		umami?: { track(name: string, data: Record<string, string>): unknown };
	}

	namespace App {
		// interface Error {}
		// interface Locals {}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
