import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

// Testing Library は globals: true でないと自動で後片付けしないので、ここで行う
afterEach(() => {
  cleanup();
});
