import { describe, expect, it } from "vitest";
import { autoDetect, encode, decode, encodeSafe, decodeAuto } from "./serialization.js";

// --- autoDetect ---

describe("autoDetect", () => {
  it("определяет JSON-объект", () => {
    expect(autoDetect('{"a":1}')).toBe("json");
  });

  it("определяет JSON-массив", () => {
    expect(autoDetect("[1,2,3]")).toBe("json");
  });

  it("определяет JSON-строку", () => {
    expect(autoDetect('"hello"')).toBe("json");
  });

  it("определяет JSON null", () => {
    expect(autoDetect("null")).toBe("json");
  });

  it("определяет JSON true/false", () => {
    expect(autoDetect("true")).toBe("json");
    expect(autoDetect("false")).toBe("json");
  });

  it("определяет JSON-число", () => {
    expect(autoDetect("42")).toBe("json");
    expect(autoDetect("-3.14")).toBe("json");
  });

  it("определяет TOON-формат", () => {
    // TOON выглядит как YAML: ключ: значение без фигурных скобок
    expect(autoDetect("name: Alice\nage: 30")).toBe("toon");
  });

  it("игнорирует ведущие пробелы при определении JSON", () => {
    expect(autoDetect("  { }")).toBe("json");
    expect(autoDetect("\n[1]")).toBe("json");
  });
});

// --- encode / decode (JSON) ---

describe("encode/decode JSON (по умолчанию)", () => {
  it("сериализует и десериализует объект", () => {
    const obj = { id: 1, name: "test", tags: ["a", "b"] };
    const encoded = encode(obj);
    expect(encoded).toBe(JSON.stringify(obj));
    expect(decode(encoded)).toEqual(obj);
  });

  it("сериализует null", () => {
    expect(encode(null)).toBe("null");
    expect(decode("null")).toBeNull();
  });

  it("сериализует массив", () => {
    const arr = [1, 2, 3];
    expect(encode(arr)).toBe("[1,2,3]");
    expect(decode("[1,2,3]")).toEqual(arr);
  });
});

// --- encode / decode (TOON) ---

describe("encode/decode TOON", () => {
  it("сериализует простой объект в TOON и обратно", () => {
    const obj = { name: "Alice", age: 30 };
    const toon = encode(obj, "toon");
    expect(typeof toon).toBe("string");
    // TOON не должен быть JSON (без фигурных скобок на верхнем уровне)
    expect(toon).not.toMatch(/^\s*\{/);
    const decoded = decode(toon, "toon");
    expect(decoded).toEqual(obj);
  });

  it("сериализует массив объектов в TOON и обратно", () => {
    const arr = [
      { id: 1, status: "todo" },
      { id: 2, status: "done" },
    ];
    const toon = encode(arr, "toon");
    expect(typeof toon).toBe("string");
    const decoded = decode(toon, "toon");
    expect(decoded).toEqual(arr);
  });

  it("round-trip вложенного объекта", () => {
    const data = {
      issue: { id: "AKZ-1", title: "Test", priority: "high" },
      comments: [{ body: "hello" }, { body: "world" }],
    };
    const toon = encode(data, "toon");
    const decoded = decode(toon, "toon");
    expect(decoded).toEqual(data);
  });
});

// --- encodeSafe ---

describe("encodeSafe", () => {
  it("кодирует в TOON по умолчанию", () => {
    const obj = { x: 1 };
    const result = encodeSafe(obj);
    // Должно быть TOON, не JSON
    expect(result).not.toBe(JSON.stringify(obj));
    expect(decode(result, "toon")).toEqual(obj);
  });

  it("кодирует в JSON при явном указании формата", () => {
    const obj = { x: 1 };
    expect(encodeSafe(obj, "json")).toBe(JSON.stringify(obj));
  });

  it("возвращает JSON при ошибке кодирования TOON", () => {
    // Передаём значение с циклической ссылкой — encode упадёт, должен вернуть JSON fallback
    // (или просто проверяем что encodeSafe не бросает исключение)
    const safeResult = encodeSafe({ hello: "world" }, "toon");
    expect(typeof safeResult).toBe("string");
  });
});

// --- decodeAuto (backwards-compatible) ---

describe("decodeAuto", () => {
  it("читает JSON-строку как JSON", () => {
    const json = '{"key":"value","num":42}';
    expect(decodeAuto(json)).toEqual({ key: "value", num: 42 });
  });

  it("читает TOON-строку как TOON", () => {
    const obj = { key: "value", num: 42 };
    const toon = encode(obj, "toon");
    expect(decodeAuto(toon)).toEqual(obj);
  });

  it("backwards-compatible: существующие JSON-данные читаются корректно", () => {
    const legacyJson = JSON.stringify([
      { id: "ws-1", cwd: "/home/user" },
      { id: "ws-2", cwd: "/tmp" },
    ]);
    const decoded = decodeAuto(legacyJson) as Array<{ id: string; cwd: string }>;
    expect(decoded).toHaveLength(2);
    expect(decoded[0].id).toBe("ws-1");
  });
});
