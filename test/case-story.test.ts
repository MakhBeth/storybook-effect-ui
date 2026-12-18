// @vitest-environment happy-dom
import { assert, describe, it } from "@effect/vitest";
import type { Args, ArgTypes } from "storybook/internal/types";
import { caseStory, renderStory, type StoryObj } from "../src/index.ts";
import { render } from "../src/render.ts";
import { argTypesEnhancer } from "../src/schema-arg-types.ts";
import { FieldCases } from "./field.fixtures.ts";

type RenderContext = Parameters<typeof render>[1];

type EnhancerContext = Parameters<typeof argTypesEnhancer>[0];

function setup() {
  const canvas = document.createElement("div");
  const errors: Array<string> = [];

  document.body.replaceChildren(canvas);

  /** Renders `story` as Storybook does: args and parameters in, a mounted canvas out. */
  const show = <A extends Args>(story: StoryObj<A>, args: Args = story.args ?? {}) => {
    const context = {
      title: "Field",
      component: undefined,
      parameters: story.parameters ?? {},
      globals: {},
      // SAFETY: the render function reads only these fields of the context.
    } as unknown as RenderContext;

    return renderStory(
      {
        id: "field--story",
        forceRemount: false,
        args,
        parameters: story.parameters ?? {},
        story: () => render(args, context),
      },
      canvas,
      {
        showMain: () => undefined,
        showError: (error) => errors.push(`${error.title}: ${error.description}`),
        action: () => () => undefined,
        updateArgs: () => undefined,
      },
    );
  };

  return { canvas, errors, show };
}

describe("caseStory", () => {
  it("starts the story from the case's props", () => {
    assert.deepStrictEqual(caseStory(FieldCases.saved).args, { label: "Email" });
  });

  it("refuses a case whose props are an Effect, which Controls could not edit", () => {
    assert.throws(() => caseStory(FieldCases.fromEffect), "Field/fromEffect has Effect props");
  });

  it("mounts the case's component from the case's Model", async () => {
    const { canvas, errors, show } = setup();

    await show(caseStory(FieldCases.saved));

    assert.strictEqual(canvas.textContent, "Email|abc|saved");
    assert.deepStrictEqual(errors, []);
  });

  it("sends the case's messages, with the case's Layer around the mount", async () => {
    const { canvas, errors, show } = setup();

    await show(caseStory(FieldCases.saving));

    assert.strictEqual(canvas.textContent, "Email|abc|saving");
    assert.deepStrictEqual(errors, []);
  });

  it("gives new args to the mounted case without remounting it", async () => {
    const { canvas, show } = setup();
    const story = caseStory(FieldCases.saved);

    await show(story);

    const paragraph = canvas.querySelector("p");

    await show(story, { label: "Mail" });

    assert.strictEqual(canvas.textContent, "Mail|abc|saved");
    assert.strictEqual(canvas.querySelector("p"), paragraph);
  });

  it("derives Controls from the case's component when the meta names none", () => {
    const context = {
      component: undefined,
      parameters: caseStory(FieldCases.empty).parameters ?? {},
      argTypes: {} satisfies ArgTypes,
      initialArgs: {},
      // SAFETY: the argTypes enhancer reads only these fields of the context.
    } as unknown as EnhancerContext;

    assert.deepStrictEqual(argTypesEnhancer(context)["label"]?.control, { type: "text" });
  });

  it("says what a story needs when it has neither a component nor a case", () => {
    const context = {
      title: "Field",
      component: undefined,
      parameters: {},
      globals: {},
      // SAFETY: the render function reads only these fields of the context.
    } as unknown as RenderContext;

    assert.throws(() => render({}, context), "caseStory");
  });
});
