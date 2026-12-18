import { assert, describe, it } from "@effect/vitest";
import { Schema } from "effect";
import { propsFromArgs } from "../src/args.ts";
import { isoText, normalizeArgs } from "../src/index.ts";

describe("isoText", () => {
  it("leaves out zero milliseconds", () => {
    assert.strictEqual(isoText(new Date("2026-11-03T09:30:00Z")), "2026-11-03T09:30:00Z");
    assert.strictEqual(isoText(new Date("2026-11-03T09:30:00.250Z")), "2026-11-03T09:30:00.250Z");
  });
});

describe("normalizeArgs", () => {
  it("turns revived Dates back into text, deeply, and drops undefined args", () => {
    const at = new Date("2026-11-03T09:30:00Z");

    assert.deepStrictEqual(
      normalizeArgs({
        now: at,
        gone: undefined,
        rows: [{ start: at, title: "Dentist", note: undefined }],
        count: 2,
      }),
      {
        now: "2026-11-03T09:30:00Z",
        rows: [{ start: "2026-11-03T09:30:00Z", title: "Dentist" }],
        count: 2,
      },
    );
  });
});

describe("propsFromArgs", () => {
  const Props = Schema.Struct({
    now: Schema.String,
    at: Schema.Date,
    count: Schema.Finite,
    label: Schema.optional(Schema.String),
  });

  it("decodes each prop as its type or from canonical JSON, dropping other args", () => {
    const props = propsFromArgs(Props, {
      now: "2026-11-03T09:30:00Z",
      at: "2026-11-03T09:30:00.000Z",
      count: 3,
      preset: "Household",
    });

    assert.strictEqual(props.now, "2026-11-03T09:30:00Z");
    assert.instanceOf(props.at, Date);
    assert.strictEqual(props.at.toISOString(), "2026-11-03T09:30:00.000Z");
    assert.strictEqual(props.count, 3);
    assert.notProperty(props, "preset");
    assert.notProperty(props, "label");
  });

  it("reads a Date or a date control's milliseconds as ISO text", () => {
    const at = new Date("2026-11-03T09:30:00Z");

    assert.strictEqual(propsFromArgs(Props, { now: at, at, count: 0 }).now, "2026-11-03T09:30:00Z");
    assert.strictEqual(
      propsFromArgs(Props, { now: at.getTime(), at, count: 0 }).now,
      "2026-11-03T09:30:00Z",
    );
  });

  it("throws the decoding error for an invalid arg", () => {
    assert.throws(() => propsFromArgs(Props, { now: "x", at: new Date(0), count: "many" }));
  });
});
