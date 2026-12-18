import { Predicate, Schema, type JsonSchema } from "effect";
import { combineParameters } from "storybook/preview-api";
import type { Args, ArgTypes, ArgTypesEnhancer, InputType } from "storybook/internal/types";
import { isTimestampText } from "./args.ts";
import { storyComponentOf } from "./story.ts";
import type { ArgValue, EffectRenderer } from "./types.ts";

type Definitions = Readonly<Record<string, JsonSchema.JsonSchema>>;

function resolve(field: JsonSchema.JsonSchema, definitions: Definitions): JsonSchema.JsonSchema {
  const ref = field["$ref"];

  if (!Predicate.isString(ref)) return field;

  const target = definitions[ref.replace(/^#\/\$defs\//, "")];

  return target === undefined ? field : resolve(target, definitions);
}

/** The JSON Schemas a field may take, with `null` left out. */
function branches(
  field: JsonSchema.JsonSchema,
  definitions: Definitions,
): ReadonlyArray<JsonSchema.JsonSchema> {
  const resolved = resolve(field, definitions);
  const union = resolved["anyOf"] ?? resolved["oneOf"];

  if (!Array.isArray(union)) return [resolved];

  // SAFETY: the subschemas of a JSON Schema document are JSON Schema objects.
  const subschemas = union.filter(Predicate.isObject) as ReadonlyArray<JsonSchema.JsonSchema>;

  const options = subschemas
    .flatMap((branch) => branches(branch, definitions))
    .filter((branch) => branch["type"] !== "null");

  return options.some(isNumberBranch) ? options.filter((branch) => !isNonFinite(branch)) : options;
}

const isNumberBranch = (branch: JsonSchema.JsonSchema) =>
  branch["type"] === "number" || branch["type"] === "integer";

const nonFinite = new Set(["Infinity", "-Infinity", "NaN"]);

/** The branch through which `Schema.Number` admits non-finite numbers as text. */
const isNonFinite = (branch: JsonSchema.JsonSchema) =>
  branch["type"] === "string" &&
  Array.isArray(branch["enum"]) &&
  branch["enum"].every((value) => nonFinite.has(value));

/** A numeric bound worth showing: not the safe-integer range every Int carries. */
const bound = (value: JsonSchema.JsonSchema[string]) =>
  Predicate.isNumber(value) && Math.abs(value) < Number.MAX_SAFE_INTEGER ? value : undefined;

/** The literal values of a field made only of `const` and `enum` branches. */
function literals(options: ReadonlyArray<JsonSchema.JsonSchema>) {
  const values: Array<unknown> = [];

  for (const option of options) {
    if (Object.hasOwn(option, "const")) values.push(option["const"]);
    else if (Array.isArray(option["enum"])) values.push(...option["enum"]);
    else return undefined;
  }

  return values;
}

function summary(options: ReadonlyArray<JsonSchema.JsonSchema>) {
  return options
    .map((option) =>
      Object.hasOwn(option, "const")
        ? JSON.stringify(option["const"])
        : Predicate.isString(option["type"])
          ? option["type"]
          : "unknown",
    )
    .join(" | ");
}

function inputType(
  name: string,
  field: JsonSchema.JsonSchema,
  required: boolean,
  definitions: Definitions,
  sample: ArgValue,
): InputType {
  const options = branches(field, definitions);

  const description = resolve(field, definitions)["description"] ?? options[0]?.["description"];

  const base: InputType = {
    name,
    type: { name: "other", value: summary(options), required },
    table: { type: { summary: summary(options) } },
    ...(Predicate.isString(description) && { description }),
  };

  const values = literals(options);

  if (values !== undefined && values.length > 0) {
    return {
      ...base,
      control: { type: values.length <= 4 ? "inline-radio" : "select" },
      options: values,
    };
  }

  const [only] = options;

  if (options.length !== 1 || only === undefined) return { ...base, control: { type: "object" } };

  switch (only["type"]) {
    case "boolean":
      return { ...base, control: { type: "boolean" } };
    case "integer":
    case "number":
      return {
        ...base,
        control: {
          type: "number",
          ...(bound(only["minimum"]) !== undefined && { min: only["minimum"] }),
          ...(bound(only["maximum"]) !== undefined && { max: only["maximum"] }),
          ...(only["type"] === "integer" && { step: 1 }),
        },
      };
    case "string":
      return { ...base, control: { type: isTimestampText(sample) ? "date" : "text" } };
    default:
      return { ...base, control: { type: "object" } };
  }
}

/**
 * Controls for the top-level props of a Schema, from its canonical JSON
 * Schema: radios or selects for literals, booleans, numbers with their
 * bounds, text, and JSON for objects and arrays. A string prop whose value in
 * `sample` is a UTC timestamp gets a date control, because Storybook turns
 * such text into a Date that a text control can't show.
 */
export function schemaArgTypes(schema: Schema.Top, sample: Readonly<Args> = {}): ArgTypes {
  const { schema: root, definitions } = Schema.toJsonSchemaDocument(Schema.toType(schema));
  const resolved = resolve(root, definitions);
  const properties = resolved["properties"];
  const required = Array.isArray(resolved["required"]) ? resolved["required"] : [];

  if (!Predicate.isObject(properties)) return {};

  const argTypes: ArgTypes = {};

  for (const [name, field] of Object.entries(properties)) {
    if (!Predicate.isObject(field)) continue;

    argTypes[name] = inputType(
      name,
      // SAFETY: the properties of a JSON Schema object are JSON Schema objects.
      field as JsonSchema.JsonSchema,
      required.includes(name),
      definitions,
      sample[name],
    );
  }

  return argTypes;
}

/**
 * Derives argTypes from the props Schema of the story's component, or of
 * its case's. ArgTypes the story declares are merged over them.
 */
export const argTypesEnhancer: ArgTypesEnhancer<EffectRenderer> = (context) => {
  const { argTypes, initialArgs } = context;
  const component = storyComponentOf(context.component, context.parameters);

  if (component === undefined) return argTypes;

  // SAFETY: merging argTypes records yields an argTypes record.
  return combineParameters(
    schemaArgTypes(component.props, initialArgs),
    argTypes,
  ) as typeof argTypes;
};
