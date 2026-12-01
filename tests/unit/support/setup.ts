// Register jest-dom matchers on the global `expect`. Importing "@testing-library/jest-dom/vitest"
// pulls `expect` from the "vitest" module, which breaks the test globals in this Vitest version.
import * as matchers from "@testing-library/jest-dom/matchers";

expect.extend(matchers);
