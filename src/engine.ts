import { browserCrypto, type Engine, nativeMath, nodeCrypto } from "random-js";

/** Web Crypto engine: available in browsers and Node ≥ 22, so core runs unchanged in both. */
export const DEFAULT_ENGINE: Engine = browserCrypto;

/** Returns the identifier of a random engine, or "unknown" if unrecognized. */
export function getEngineId(engine: unknown): string {
	if (engine === nodeCrypto) return "nodeCrypto";
	if (engine === nativeMath) return "nativeMath";
	if (engine === browserCrypto) return "browserCrypto";
	try {
		// biome-ignore lint/suspicious/noExplicitAny: needed for dynamic access
		const e = engine as any;
		if (e && typeof e === "object") {
			if (typeof e.name === "string" && e.name) return e.name;
			if (e.constructor?.name) return e.constructor.name;
		}
	} catch {
		/* ignore */
	}
	return "unknown";
}

/** Returns the random engine matching the given name. */
export function getEngine(engine: "nativeMath" | "browserCrypto" | "nodeCrypto"): Engine {
	switch (engine) {
		case "browserCrypto":
			return browserCrypto;
		case "nodeCrypto":
			return nodeCrypto;
		default:
			return nativeMath;
	}
}
