/**
 * Judge an item (an asset, a taxpayer, ...) against the rules of an OKF bundle's ontology.
 *
 * The ontology is a Markdown document (frontmatter `type: Ontology`) holding an onto-schema JSON
 * block. Nothing here knows tax law: the questions to ask come from the ontology's properties,
 * the judgements from its defined concepts, and every judgement cites the bundle's sources.
 */
import {
  evaluateFacts,
  extractOntologyJSON,
  schemaFromJSON,
  SchemaJSONError,
  type Citation,
  type FactNeed,
  type Schema,
} from "onto-ts";

export type FieldType = "integer" | "string" | "boolean" | "date";

/** One question about the item, or about something it refers to (`group`). */
export interface RuleField {
  /** The property the answer is stored under. */
  property: string;
  label: string;
  type: FieldType;
  /** For a field about a related individual: the object property that leads to it. */
  group?: string;
}

/** A related individual the item refers to through an object property (e.g. its owner). */
export interface RuleGroup {
  property: string;
  label: string;
  concept: string;
  conceptLabel: string;
}

export interface RuleForm {
  concept: string;
  conceptLabel: string;
  fields: RuleField[];
  groups: RuleGroup[];
}

export type Answer = number | string | boolean;
/** Answers keyed by property; related individuals' answers under their object property. */
export interface RuleAnswers {
  values: Record<string, Answer | undefined>;
  related: Record<string, Record<string, Answer | undefined>>;
}

export interface Judgement {
  concept: string;
  label: string;
  status: "entailed" | "refuted" | "unknown";
  explanation: string;
  citations: readonly Citation[];
  /** Fields whose answers would decide an unknown judgement. Keys are `group/property` or `property`. */
  missing: string[];
  /** Missing facts the form cannot ask (relations, closures, memberships). */
  otherNeeds: string[];
}

export class RuleBookError extends Error {
  constructor(message: string, readonly issues: readonly { path: string; message: string }[] = []) {
    super(issues.length > 0 ? `${message}\n${issues.map(i => `${i.path}: ${i.message}`).join("\n")}` : message);
    this.name = "RuleBookError";
  }
}

const SUBJECT = "item";

/** Read the ontology from an OKF ontology document (or bare onto-schema JSON). */
export function loadRuleBook(markdown: string): Schema {
  const json = markdown.trimStart().startsWith("{") ? markdown : extractOntologyJSON(markdown);
  if (json === null) throw new RuleBookError("No onto-schema/1 JSON block found in this document.");
  try {
    return schemaFromJSON(json);
  } catch (error) {
    if (error instanceof SchemaJSONError) throw new RuleBookError("The ontology is invalid.", error.issues);
    throw error;
  }
}

function conceptLabel(schema: Schema, name: string): string {
  return schema.conceptMeta(name).label() ?? name;
}

function dataField(schema: Schema, property: string, group?: string): RuleField | null {
  const spec = schema.properties.get(property);
  if (!spec || spec.isObject() || spec.isTerm()) return null;
  const field: RuleField = { property, label: spec.label ?? property, type: spec.type as FieldType };
  if (group) field.group = group;
  return field;
}

/** Properties an individual of `concept` can carry: its own and its ancestors'. */
function propertiesOf(schema: Schema, concept: string): string[] {
  const out: string[] = [];
  for (const ancestor of schema.ancestorsOf(concept)) {
    for (const p of schema.conceptMeta(ancestor).properties) if (!out.includes(p)) out.push(p);
  }
  return out;
}

/**
 * Concepts the user describes: undefined concepts (nothing infers them) that carry properties
 * and have defined concepts below them to judge.
 */
export function subjectConcepts(schema: Schema): string[] {
  return [...schema.concepts.keys()].filter(name =>
    schema.conceptMeta(name).axioms.length === 0
    && propertiesOf(schema, name).length > 0
    && judgementsOf(schema, name).length > 0,
  );
}

/** The defined concepts below `concept`: the judgements to show for it. */
export function judgementsOf(schema: Schema, concept: string): string[] {
  return schema.descendantsOf(concept).filter(name => schema.conceptMeta(name).axioms.length > 0);
}

/** The questions to ask about an individual of `concept`, and about the individuals it refers to. */
export function ruleForm(schema: Schema, concept: string): RuleForm {
  const fields: RuleField[] = [];
  const groups: RuleGroup[] = [];
  for (const property of propertiesOf(schema, concept)) {
    const spec = schema.properties.get(property);
    if (!spec) continue;
    if (spec.isObject() && spec.range) {
      groups.push({ property, label: spec.label ?? property, concept: spec.range, conceptLabel: conceptLabel(schema, spec.range) });
      for (const inner of propertiesOf(schema, spec.range)) {
        const field = dataField(schema, inner, property);
        if (field) fields.push(field);
      }
      continue;
    }
    const field = dataField(schema, property);
    if (field) fields.push(field);
  }
  return { concept, conceptLabel: conceptLabel(schema, concept), fields, groups };
}

function present(values: Record<string, Answer | undefined>): Record<string, Answer> {
  const out: Record<string, Answer> = {};
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== "") out[key] = value;
  }
  return out;
}

// Missing facts are about the item itself; a relation need points at a related individual's fields.
function collectNeeds(needs: readonly FactNeed[], form: RuleForm, missing: Set<string>, other: Set<string>): void {
  for (const need of needs) {
    if (need.kind === "relation" && need.property && form.groups.some(g => g.property === need.property)) {
      // The related individual exists once its group is answered; what it still needs comes from its own concept.
      for (const field of form.fields.filter(f => f.group === need.property)) missing.add(`${need.property}/${field.property}`);
      continue;
    }
    if (need.kind === "value" && need.property) {
      missing.add(need.property);
      continue;
    }
    if (need.needs) collectNeeds(need.needs, form, missing, other);
    if (need.options) for (const option of need.options) collectNeeds(option, form, missing, other);
    if (need.alternatives) collectNeeds(need.alternatives, form, missing, other);
    if (!need.needs && !need.options && !need.alternatives && need.kind !== "value") other.add(need.message);
  }
}

/** Judge the answers against every defined concept below the form's concept. */
export function checkRules(schema: Schema, form: RuleForm, answers: RuleAnswers): Judgement[] {
  const individuals: Record<string, { types: string[]; values: Record<string, Answer> }> = {};
  const values = present(answers.values);
  for (const group of form.groups) {
    const related = present(answers.related[group.property] ?? {});
    if (Object.keys(related).length === 0) continue;
    const id = `${SUBJECT}_${group.property}`;
    individuals[id] = { types: [group.concept], values: related };
    values[group.property] = id;
  }
  individuals[SUBJECT] = { types: [form.concept], values };
  const concepts = judgementsOf(schema, form.concept);
  const result = evaluateFacts(schema, { individuals }, { individuals: [SUBJECT], concepts, evidence: false });
  if (result.status === "invalid_facts") throw new RuleBookError("Some answers do not fit the ontology.", result.issues);
  if (result.status === "inconsistent") {
    throw new RuleBookError(result.conflicts.map(c => c.explanation).join("\n\n"));
  }
  return result.individuals[0].concepts.map(entry => {
    const missing = new Set<string>();
    const other = new Set<string>();
    if (entry.missing) collectNeeds(entry.missing, form, missing, other);
    const answered = (key: string): boolean => {
      const [group, property] = key.includes("/") ? key.split("/") : [undefined, key];
      const value = group ? answers.related[group]?.[property] : answers.values[property];
      return value !== undefined && value !== "";
    };
    return {
      concept: entry.concept,
      label: entry.label ?? entry.concept,
      status: entry.status,
      explanation: entry.explanation,
      citations: entry.citations,
      missing: [...missing].filter(key => !answered(key)),
      otherNeeds: [...other],
    };
  });
}
