import { encode as toonEncode, decode as toonDecode } from "@toon-format/toon";

/**
 * Supported serialization formats.
 * "json"  — standard JSON (default, backwards-compatible)
 * "toon"  — Token-Oriented Object Notation, ~40% fewer tokens for uniform arrays
 */
export type SerializationFormat = "json" | "toon";

/**
 * Определяет формат строки — JSON или TOON.
 *
 * JSON-значения начинаются с символов: { [ " и литералов null/true/false/цифра.
 * Всё остальное считается TOON.
 */
export function autoDetect(raw: string): SerializationFormat {
  const trimmed = raw.trimStart();
  if (
    trimmed.startsWith("{") ||
    trimmed.startsWith("[") ||
    trimmed.startsWith('"') ||
    trimmed.startsWith("null") ||
    trimmed.startsWith("true") ||
    trimmed.startsWith("false") ||
    /^-?\d/.test(trimmed)
  ) {
    return "json";
  }
  return "toon";
}

/**
 * Сериализует данные в JSON или TOON.
 * Drop-in замена для JSON.stringify.
 *
 * @param data    - значение для сериализации
 * @param format  - целевой формат (по умолчанию "json")
 * @returns строка в указанном формате
 */
export function encode(data: unknown, format: SerializationFormat = "json"): string {
  if (format === "toon") {
    return toonEncode(data, { keyFolding: "safe" });
  }
  return JSON.stringify(data);
}

/**
 * Десериализует строку из JSON или TOON.
 * Drop-in замена для JSON.parse.
 *
 * @param raw     - входная строка
 * @param format  - формат входных данных (по умолчанию "json")
 * @returns десериализованное значение
 */
export function decode(raw: string, format: SerializationFormat = "json"): unknown {
  if (format === "toon") {
    return toonDecode(raw, { expandPaths: "safe", strict: false });
  }
  return JSON.parse(raw) as unknown;
}

/**
 * Сериализует данные в TOON с fallback на JSON при ошибке.
 * Безопасная версия encode для непредсказуемых структур.
 *
 * @param data    - значение для сериализации
 * @param format  - целевой формат (по умолчанию "toon")
 * @returns строка в указанном формате или JSON при ошибке кодирования
 */
export function encodeSafe(data: unknown, format: SerializationFormat = "toon"): string {
  try {
    return encode(data, format);
  } catch {
    return JSON.stringify(data);
  }
}

/**
 * Десериализует строку с автоопределением формата.
 * Совместима с существующими JSON-данными: если строка выглядит как JSON — читается как JSON.
 *
 * @param raw - входная строка в любом поддерживаемом формате
 * @returns десериализованное значение
 */
export function decodeAuto(raw: string): unknown {
  return decode(raw, autoDetect(raw));
}
