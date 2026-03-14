import type { NextFunction, Request, Response } from "express";
import { describe, expect, it, vi } from "vitest";
import { toonFormatMiddleware } from "../middleware/toon-format.js";

function makeReq(format?: string): Request {
  return {
    query: format !== undefined ? { format } : {},
  } as unknown as Request;
}

function makeRes() {
  const captured: { body?: string; contentType?: string } = {};
  const res = {
    setHeader: vi.fn((key: string, value: string) => {
      if (key === "Content-Type") captured.contentType = value;
    }),
    send: vi.fn((body: string) => {
      captured.body = body;
      return res;
    }),
    json: vi.fn((body: unknown) => {
      captured.body = JSON.stringify(body);
      return res;
    }),
  } as unknown as Response;
  return { res, captured };
}

describe("toonFormatMiddleware", () => {
  it("вызывает next() без изменений если format не указан", () => {
    const req = makeReq();
    const { res } = makeRes();
    const next = vi.fn() as unknown as NextFunction;

    toonFormatMiddleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    // res.json не должен быть переопределён — вызов оригинального json не меняет send
    (res.json as ReturnType<typeof vi.fn>).mockImplementation((body: unknown) => {
      return (res.send as ReturnType<typeof vi.fn>)(JSON.stringify(body));
    });
    res.json({ hello: "world" });
    expect(res.send).toHaveBeenCalledWith(JSON.stringify({ hello: "world" }));
    expect(res.setHeader).not.toHaveBeenCalled();
  });

  it("вызывает next() без изменений если format=json", () => {
    const req = makeReq("json");
    const { res } = makeRes();
    const next = vi.fn() as unknown as NextFunction;

    toonFormatMiddleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();
    expect(res.setHeader).not.toHaveBeenCalled();
  });

  it("переопределяет res.json и устанавливает Content-Type при format=toon", () => {
    const req = makeReq("toon");
    const { res, captured } = makeRes();
    const next = vi.fn() as unknown as NextFunction;

    toonFormatMiddleware(req, res, next);

    expect(next).toHaveBeenCalledOnce();

    // Вызываем переопределённый res.json
    res.json({ id: "abc", name: "Test" });

    expect(captured.contentType).toBe("text/plain; charset=utf-8; format=toon");
    expect(res.send).toHaveBeenCalledOnce();
    // Тело должно быть строкой (TOON-encoded), не JSON
    expect(typeof captured.body).toBe("string");
    expect(captured.body).not.toBe("");
  });

  it("TOON-кодирует массив объектов при format=toon", () => {
    const req = makeReq("toon");
    const { res, captured } = makeRes();
    const next = vi.fn() as unknown as NextFunction;

    toonFormatMiddleware(req, res, next);

    const data = [
      { id: "1", title: "Issue 1", status: "todo" },
      { id: "2", title: "Issue 2", status: "in_progress" },
    ];

    res.json(data);

    expect(captured.contentType).toBe("text/plain; charset=utf-8; format=toon");
    expect(typeof captured.body).toBe("string");
    // TOON для однородного массива — табличный формат с заголовком колонок
    expect(captured.body).toMatch(/\{id,title,status\}/);
  });

  it("без format=toon JSON-формат не нарушен", () => {
    const req = makeReq();
    const { res, captured } = makeRes();
    const next = vi.fn() as unknown as NextFunction;

    toonFormatMiddleware(req, res, next);

    // Оригинальный res.json работает без изменений
    res.json({ error: "not found" });

    // send не должен быть вызван через middleware (json не переопределён)
    expect(res.setHeader).not.toHaveBeenCalled();
    expect(captured.body).toBe(JSON.stringify({ error: "not found" }));
  });

  it("обрабатывает null-тело при format=toon без ошибки", () => {
    const req = makeReq("toon");
    const { res } = makeRes();
    const next = vi.fn() as unknown as NextFunction;

    toonFormatMiddleware(req, res, next);

    expect(() => res.json(null)).not.toThrow();
    expect(res.send).toHaveBeenCalledOnce();
  });
});
