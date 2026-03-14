import { describe, it, expect, vi, afterEach } from "vitest";
import { execute } from "./execute.js";
import type { AdapterExecutionContext } from "../types.js";

// Мок-агент для тестов
const mockAgent = {
  id: "agent-1",
  companyId: "company-1",
  name: "Test Agent",
  adapterType: "http",
  adapterConfig: {},
};

const baseCtx: AdapterExecutionContext = {
  runId: "run-1",
  agent: mockAgent,
  runtime: { sessionId: null, sessionParams: null, sessionDisplayId: null, taskKey: null },
  config: { url: "http://example.com/hook" },
  context: {},
  onLog: async () => {},
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("http adapter: Content-Type по умолчанию (JSON)", () => {
  it("отправляет application/json когда serializationFormat не задан", async () => {
    const fetched: RequestInit[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      fetched.push(init);
      return new Response(null, { status: 200 });
    });

    await execute(baseCtx);

    expect(fetched).toHaveLength(1);
    const headers = fetched[0].headers as Record<string, string>;
    expect(headers["content-type"]).toBe("application/json");
    const body = JSON.parse(fetched[0].body as string);
    expect(body.agentId).toBe("agent-1");
    expect(body.runId).toBe("run-1");
  });

  it("отправляет application/json когда serializationFormat явно 'json'", async () => {
    const fetched: RequestInit[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      fetched.push(init);
      return new Response(null, { status: 200 });
    });

    await execute({ ...baseCtx, serializationFormat: "json" });

    const headers = fetched[0].headers as Record<string, string>;
    expect(headers["content-type"]).toBe("application/json");
  });
});

describe("http adapter: Content-Type TOON", () => {
  it("отправляет text/toon когда serializationFormat = 'toon'", async () => {
    const fetched: RequestInit[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      fetched.push(init);
      return new Response(null, { status: 200 });
    });

    await execute({ ...baseCtx, serializationFormat: "toon" });

    expect(fetched).toHaveLength(1);
    const headers = fetched[0].headers as Record<string, string>;
    expect(headers["content-type"]).toBe("text/toon");
  });

  it("тело запроса в TOON не является валидным JSON", async () => {
    const fetched: RequestInit[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      fetched.push(init);
      return new Response(null, { status: 200 });
    });

    await execute({ ...baseCtx, serializationFormat: "toon" });

    const body = fetched[0].body as string;
    expect(() => JSON.parse(body)).toThrow(); // TOON — не JSON
    expect(body).toContain("agentId"); // но данные присутствуют
  });

  it("пользовательские заголовки не перезаписывают content-type TOON", async () => {
    const fetched: RequestInit[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      fetched.push(init);
      return new Response(null, { status: 200 });
    });

    await execute({
      ...baseCtx,
      serializationFormat: "toon",
      config: {
        url: "http://example.com/hook",
        headers: { "x-custom": "value" },
      },
    });

    const headers = fetched[0].headers as Record<string, string>;
    // content-type устанавливается первым, пользовательские headers идут после
    expect(headers["content-type"]).toBe("text/toon");
    expect(headers["x-custom"]).toBe("value");
  });

  it("backwards-compatible: JSON по умолчанию не ломает существующие интеграции", async () => {
    const fetched: RequestInit[] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      fetched.push(init);
      return new Response(null, { status: 200 });
    });

    // Старый вызов без serializationFormat — должен работать как раньше
    const result = await execute(baseCtx);

    expect(result.exitCode).toBe(0);
    const headers = fetched[0].headers as Record<string, string>;
    expect(headers["content-type"]).toBe("application/json");
  });
});
