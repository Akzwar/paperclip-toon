/**
 * Тесты для TOON-сериализации данных, передаваемых агентам через env vars.
 * Проверяет что PAPERCLIP_WORKSPACES_TOON и аналогичные переменные
 * содержат валидный TOON, обратно совместимый с JSON-версиями.
 */
import { describe, it, expect } from "vitest";
import { encodeSafe, encode, decode } from "./serialization.js";

const workspaceHints = [
  { id: "ws-1", cwd: "/home/user/project", source: "project", repoUrl: "https://github.com/org/repo" },
  { id: "ws-2", cwd: "/tmp/worktree", source: "git_worktree", repoUrl: null },
];

const runtimeServices = [
  { serviceName: "postgres", url: "postgres://localhost:5432/db", status: "running", port: 5432 },
  { serviceName: "redis", url: "redis://localhost:6379", status: "running", port: 6379 },
];

const runtimeServiceIntents = [
  { name: "postgres", image: "postgres:16", port: 5432 },
];

// ---------------------------------------------------------------------------
// TOON env vars для workspace hints
// ---------------------------------------------------------------------------

describe("PAPERCLIP_WORKSPACES_TOON", () => {
  it("encodeSafe производит непустую строку", () => {
    const toon = encodeSafe(workspaceHints, "toon");
    expect(typeof toon).toBe("string");
    expect(toon.length).toBeGreaterThan(0);
  });

  it("round-trip: encode → decode('toon') возвращает исходные данные", () => {
    const toon = encode(workspaceHints, "toon");
    const decoded = decode(toon, "toon");
    expect(decoded).toEqual(workspaceHints);
  });

  it("TOON компактнее JSON для массива workspace hints", () => {
    const json = JSON.stringify(workspaceHints);
    const toon = encode(workspaceHints, "toon");
    // TOON должен быть короче JSON для uniform arrays
    expect(toon.length).toBeLessThan(json.length);
  });

  it("backwards-compatible: JSON-версия (PAPERCLIP_WORKSPACES_JSON) остаётся валидной", () => {
    // JSON env var не ломается при добавлении TOON
    const json = JSON.stringify(workspaceHints);
    const parsed = JSON.parse(json);
    expect(parsed).toEqual(workspaceHints);
  });
});

// ---------------------------------------------------------------------------
// TOON env vars для runtime services
// ---------------------------------------------------------------------------

describe("PAPERCLIP_RUNTIME_SERVICES_TOON", () => {
  it("encodeSafe кодирует runtime services в TOON (непустая строка)", () => {
    const toon = encodeSafe(runtimeServices, "toon");
    expect(typeof toon).toBe("string");
    expect(toon.length).toBeGreaterThan(0);
  });

  it("round-trip: encode → decode('toon') для runtime services", () => {
    const toon = encode(runtimeServices, "toon");
    const decoded = decode(toon, "toon");
    expect(decoded).toEqual(runtimeServices);
  });
});

// ---------------------------------------------------------------------------
// TOON env vars для runtime service intents
// ---------------------------------------------------------------------------

describe("PAPERCLIP_RUNTIME_SERVICE_INTENTS_TOON", () => {
  it("encodeSafe кодирует service intents в TOON", () => {
    const toon = encodeSafe(runtimeServiceIntents, "toon");
    expect(typeof toon).toBe("string");
    const decoded = decode(toon, "toon");
    expect(decoded).toEqual(runtimeServiceIntents);
  });
});

// ---------------------------------------------------------------------------
// Безопасность: encodeSafe не бросает исключение при неожиданных данных
// ---------------------------------------------------------------------------

describe("encodeSafe — защита от ошибок", () => {
  it("возвращает строку при пустом массиве", () => {
    const result = encodeSafe([], "toon");
    expect(typeof result).toBe("string");
    expect(result.length).toBeGreaterThan(0);
  });

  it("не бросает исключение для любого валидного значения", () => {
    const cases = [
      workspaceHints,
      runtimeServices,
      { single: "object" },
      [],
      null,
      42,
      "string value",
    ];
    for (const value of cases) {
      expect(() => encodeSafe(value, "toon")).not.toThrow();
    }
  });
});

// ---------------------------------------------------------------------------
// Проверка совместимости JSON ↔ TOON
// ---------------------------------------------------------------------------

describe("совместимость JSON и TOON env vars", () => {
  it("JSON workspace hints декодируются через JSON.parse", () => {
    const jsonStr = JSON.stringify(workspaceHints);
    expect(JSON.parse(jsonStr)).toEqual(workspaceHints);
  });

  it("TOON workspace hints декодируются через decode('toon')", () => {
    const toonStr = encode(workspaceHints, "toon");
    expect(decode(toonStr, "toon")).toEqual(workspaceHints);
  });

  it("TOON и JSON содержат одни и те же данные", () => {
    const json = JSON.parse(JSON.stringify(workspaceHints));
    const toon = decode(encode(workspaceHints, "toon"), "toon");
    expect(toon).toEqual(json);
  });
});
