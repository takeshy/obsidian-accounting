import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { checkRules, judgementsOf, loadRuleBook, RuleBookError, ruleForm, subjectConcepts } from "./rule-check";

const json = readFileSync(new URL("./fixtures/shori-kubun.json", import.meta.url), "utf8");
const markdown = `---\ntype: Ontology\ntitle: 処理区分\n---\n\n\`\`\`json\n${json}\n\`\`\`\n`;

describe("rule check", () => {
  const schema = loadRuleBook(markdown);

  it("derives subjects, questions and judgements from the ontology", () => {
    expect(subjectConcepts(schema).sort()).toEqual(["Asset", "Taxpayer"]);
    expect(judgementsOf(schema, "Asset")).toEqual(expect.arrayContaining(["ShogakuAsset", "IkkatsuOption", "ChushoTokureiOption"]));
    const form = ruleForm(schema, "Asset");
    expect(form.fields).toContainEqual({ property: "acquired_on", label: "取得日", type: "date" });
    expect(form.groups).toEqual([{ property: "owner", label: "所有者", concept: "Taxpayer", conceptLabel: "個人事業者" }]);
    expect(form.fields).toContainEqual({ property: "employees", label: "常時使用する従業員の数", type: "integer", group: "owner" });
  });

  it("judges an asset and cites the provisions", () => {
    const form = ruleForm(schema, "Asset");
    const results = checkRules(schema, form, {
      values: { acquisition_cost: 150000, acquired_on: "2026-06-01", lease_asset: false, lent_not_main: false, short_life: false },
      related: { owner: { blue_return: true, employees: 1 } },
    });
    const byConcept = Object.fromEntries(results.map(r => [r.concept, r]));
    expect(byConcept.ShogakuAsset.status).toBe("refuted");
    expect(byConcept.IkkatsuOption.status).toBe("entailed");
    expect(byConcept.ChushoTokureiOption.status).toBe("entailed");
    expect(byConcept.ChushoTokureiOption.citations.map(c => c.id)).toContain("sochi-28-2");
  });

  it("points at the unanswered questions that would decide a judgement", () => {
    const form = ruleForm(schema, "Asset");
    const results = checkRules(schema, form, { values: { acquisition_cost: 150000 }, related: { owner: { blue_return: true } } });
    const chusho = results.find(r => r.concept === "ChushoTokureiOption")!;
    expect(chusho.status).toBe("unknown");
    expect(chusho.missing).toEqual(expect.arrayContaining(["lease_asset", "lent_not_main", "acquired_on", "owner/employees"]));
    expect(chusho.missing).not.toContain("owner/blue_return");
    expect(chusho.missing).not.toContain("acquisition_cost");
  });

  it("explains broken ontologies and answers", () => {
    expect(() => loadRuleBook("# nothing")).toThrow(RuleBookError);
    const form = ruleForm(schema, "Asset");
    expect(() => checkRules(schema, form, { values: { acquired_on: "2026-02-30" }, related: {} })).toThrow(/acquired_on/);
  });
});
