import { readFileSync } from "node:fs";
import path from "node:path";
import { validateSeed } from "emdash/seed";
import { describe, expect, it } from "vitest";

describe("seed/seed.json schema validation", () => {
	it("passes EmDash validateSeed with zero errors", () => {
		const raw = readFileSync(path.resolve("seed/seed.json"), "utf8");
		const seed = JSON.parse(raw);
		const result = validateSeed(seed);
		expect(result.errors).toEqual([]);
		expect(result.valid).toBe(true);
	});
});
