// Vitest runs with `globals: true` (vitest.config.mts); importing from "vitest" in a spec breaks
// its globals, so specs use describe/it/expect/vi directly and get their types from here.
/// <reference types="vitest/globals" />

import type { TestingLibraryMatchers } from "@testing-library/jest-dom/matchers";

declare module "vitest" {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface Matchers<T = unknown> extends TestingLibraryMatchers<unknown, T> {}
}
