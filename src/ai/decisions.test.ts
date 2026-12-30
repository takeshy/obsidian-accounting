import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DecisionRequest, DecisionModel } from "./providers";
import { createEmptyLedger } from "../core/ledger";
import { rowToTransaction } from "../core/csv-import";
import { postingTag } from "../core/posting-tags";
import { getLanguage, setLanguage } from "../i18n";
import { decisionClient, type DecisionLine } from "./decisions";
import { requestDraft } from "./journal";
import type { AiProvider, Receipt } from "./providers";

const post = vi.fn<(params: DecisionRequest) => Promise<unknown>>();
const models: DecisionModel[] = [
  { provider: "llm-hub", id: "api:work:~typesafe/jev-latest", name: "Jev · Work", requestDecisions: post },
  { provider: "llm-hub", id: "jev:typesafe", name: "Jev · TypeSafe", requestDecisions: post },
  { provider: "gemini-helper", id: "gemini-decision-2", name: "Gemini Decision 2", requestDecisions: post },
];
const date = "2026-01-12";
const context = {
  accounts: createEmptyLedger("JPY", "household", "2026-01-01").accounts,
  currency: "JPY", start: "2026-01-01", end: "2026-12-31", today: date, defaultDate: date, household: true,
};
const lines: DecisionLine[] = [
  { date, kind: "Expenses", description: "野菜と鶏肉", payee: "スーパー" },
  { date, kind: "Expenses", description: "洗剤" },
];
const config = { provider: models[0].provider, modelId: models[0].id };
const signal = new AbortController().signal;
const lang = getLanguage();

beforeEach(() => {
  post.mockReset();
  setLanguage("ja");
});
afterEach(() => {
  setLanguage(lang);
});

function answers({ questions }: DecisionRequest, match: string[]) {
  return { answers: Object.fromEntries(Object.entries(questions).map(([id, q], i) => {
    const choice = Object.keys(q.criteria).find(k => q.criteria[k].includes(match[i]));
    return [id, { type: "choice", choice, confidence: 0.95 }];
  })) };
}

describe("Decisions API", () => {
  it.each(models)("uses only the chosen plugin account for $name", async ({ provider, id }) => {
    const client = decisionClient(models, { provider, modelId: id })!;
    post.mockImplementation(async req => answers(req, ["home cooking", "Expenses:DailyGoods"]));
    const accounts = [...context.accounts,
      { ...context.accounts[0], name: "Expenses:Closed", type: "Expenses" as const, closeDate: "2026-01-02" },
      { ...context.accounts[0], name: "Expenses:Euro", type: "Expenses" as const, currencies: ["EUR"] }];
    const result = await client.classify({ ...context, accounts }, lines, signal);
    expect(result).toEqual([{ account: "Expenses:Food", tag: "自炊" }, { account: "Expenses:DailyGoods" }]);
    expect(post).toHaveBeenCalledTimes(1);
    const [req] = post.mock.calls[0];
    expect(req.modelId).toBe(id);
    expect(req.abortSignal).toBe(signal);
    expect(Object.keys(req).sort()).toEqual(["abortSignal", "input", "modelId", "questions"]);
    expect(JSON.stringify(req)).not.toMatch(/Assets:|Income:|Expenses:(Closed|Euro)|2026/);
    expect(Object.keys(req.questions)).toEqual(["r0", "r1"]);
    expect(req.questions.r0.type).toBe("choice");
    expect(JSON.parse(req.input)).toEqual({
      r0: { description: "野菜と鶏肉", payee: "スーパー" }, r1: { description: "洗剤" },
    });
  });

  it("does not select a fallback account or send empty evidence", async () => {
    expect(decisionClient(models)).toBeUndefined();
    expect(decisionClient([], config)).toBeUndefined();
    expect(decisionClient(models, { ...config, provider: "gemini-helper" })).toBeUndefined();
    expect(decisionClient(models, { ...config, modelId: "missing" })).toBeUndefined();
    const client = decisionClient(models, config)!;
    expect(await client.classify(context, [{ ...lines[1], description: "" }], signal)).toEqual([undefined]);
    expect(post).not.toHaveBeenCalled();
  });

  it("keeps ambiguous choices out of the draft and validates each answer", async () => {
    const client = decisionClient(models, config)!;
    const choice = (id: string, confidence = 1) => ({ type: "choice", choice: id, confidence });
    const reply = (r1: unknown) => post.mockResolvedValueOnce({ answers: { r0: choice("unknown"), r1 } });
    reply(choice("c0", 0.42));
    expect(await client.classify(context, lines, signal)).toEqual([undefined, undefined]);
    reply({ ...choice("c0"), probabilities: { c0: 0.2 } });
    expect(await client.classify(context, lines, signal)).toEqual([undefined, undefined]);
    for (const bad of [undefined, choice("__proto__"), choice("Expenses:Food"), choice("c0", 2), { type: "score", choice: "c0" }]) {
      reply(bad);
      await expect(client.classify(context, lines, signal)).rejects.toThrow();
    }
  });

  it("separates income and expenses, excludes food tags outside household mode and skips unusable accounts", async () => {
    post.mockImplementation(async req => answers(req, ["Income:Salary", "Expenses:Food"]));
    const result = await decisionClient(models, config)!.classify({ ...context, household: false }, [
      { ...lines[0], kind: "Income" }, lines[1], { ...lines[0], date: "2025-12-01" },
    ], signal);
    expect(result).toEqual([{ account: "Income:Salary" }, { account: "Expenses:Food" }, undefined]);
    const body = post.mock.calls[0][0];
    expect(JSON.stringify(body.questions.r0)).not.toContain("Expenses:");
    expect(JSON.stringify(body.questions.r1)).not.toMatch(/Income:|home cooking/);
  });

  it("bounds request sizes and ignores cancellation and late responses", async () => {
    const client = decisionClient(models, config)!;
    post.mockImplementation(async req => {
      expect(new TextEncoder().encode(JSON.stringify(req)).length).toBeLessThanOrEqual(30000);
      return answers(req, Array(50).fill("home cooking"));
    });
    const results = await client.classify(context, Array(50).fill(lines[0]), signal);
    expect(results.filter(Boolean)).toHaveLength(50);
    expect(post.mock.calls.length).toBeGreaterThan(1);
    const controller = new AbortController();
    const pending = client.classify(context, lines, controller.signal);
    controller.abort();
    await expect(pending).rejects.toThrow();
    post.mockClear();
    await expect(client.classify(context, lines, controller.signal)).rejects.toThrow();
    expect(post).not.toHaveBeenCalled();
  });
});

const receipt: Receipt = { name: "receipt.png", type: "image", data: "private-image", mimeType: "image/png" };
const draft = {
  date, payee: "スーパー", narration: "private-memo", currency: "JPY", receiptTotal: "2350",
  debit: [
    { account: "Expenses:Other", amount: "1500", item: "野菜" },
    { account: "Expenses:Other", amount: "850", item: "洗剤" },
  ],
  credit: [{ account: "Assets:Cash", amount: "2350" }],
};
const model: AiProvider = { id: "llm-hub", protocolVersion: 1, listModels: async () => [],
  streamText: async req => { req.onChunk(JSON.stringify(draft)); } };

it("classifies receipt item names without forwarding attachments, dates, notes, keys or amounts", async () => {
  post.mockImplementation(async req => answers(req, ["home cooking", "Expenses:DailyGoods"]));
  const result = await requestDraft(model, "test", context, "private-input", receipt, signal, decisionClient(models, config));
  expect(JSON.stringify(post.mock.calls[0][0])).not.toMatch(/private-|1500|850|2350|2026|test-secret/);
  expect(result.debit.map(p => [p.account, p.amount, postingTag(p)])).toEqual([
    ["Expenses:Food", 1500, "自炊"], ["Expenses:DailyGoods", 850, ""],
  ]);
  expect(result.credit[0].account).toBe("Assets:Cash");
  expect(result.decision?.applied).toBe(2);
  expect(result.receiptTotal).toBe("2350");
});

it("keeps normal drafts usable on a provider error without resending or exposing the error", async () => {
  post.mockRejectedValueOnce(new Error("private-error"));
  const client = decisionClient(models, config);
  const result = await requestDraft(model, "test", context, "", receipt, signal, client);
  expect(result.debit.map(p => p.account)).toEqual(["Expenses:Other", "Expenses:Other"]);
  expect(result.decision?.failed).toBe(true);
  expect(JSON.stringify(result)).not.toContain("private-error");
  await requestDraft(model, "test", context, "text", undefined, signal, client);
  await requestDraft(model, "test", context, "", receipt, signal);
  expect(post).toHaveBeenCalledTimes(1);
});

it("keeps the source category for missing line evidence and leaves the payment unchanged", async () => {
  const withoutItem = { ...draft, debit: [draft.debit[0], { ...draft.debit[1], item: undefined }] };
  const reader = { ...model, streamText: async (req: Parameters<AiProvider["streamText"]>[0]) => {
    req.onChunk(JSON.stringify(withoutItem));
  } };
  post.mockImplementation(async req => answers(req, ["home cooking"]));
  const result = await requestDraft(reader, "test", context, "", receipt, signal, decisionClient(models, config));
  expect(result.decision).toMatchObject({ applied: 1, total: 2 });
  expect(result.debit[1].account).toBe("Expenses:Other");
  expect(result.credit[0].amount).toBe(2350);
  expect(JSON.stringify(post.mock.calls[0][0])).not.toContain("private-memo");
});

it("keeps the reviewed food tag first in CSV imports while preserving the source marker", () => {
  const row = { rowIndex: 0, date, description: "Lunch", withdrawal: 950, deposit: 0,
    enabled: true, counterpartAccount: "Expenses:Food" };
  expect(rowToTransaction({ ...row, foodTag: "外食" }, "Assets:Bank", "JPY").tags).toEqual(["外食", "csv-import"]);
  expect(rowToTransaction({ ...row, foodTag: "" }, "Assets:Bank", "JPY").tags).toEqual(["csv-import"]);
});
