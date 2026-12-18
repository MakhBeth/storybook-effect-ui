import { Effect, Predicate, Schema } from "effect";
import type { Component, View } from "effect/ui";
import { BrowserHost, Html } from "effect/ui/html";
import { BrowserCase } from "effect/ui/html/testing";
import type { Case } from "effect/ui/testing";
import type { Parameters } from "storybook/internal/types";
import { effectParameters } from "./args.ts";
import {
  StoryComponentTypeId,
  type StoryComponent,
  type StoryEnv,
  type StoryObj,
  type UpdateStory,
} from "./types.ts";

const StoryEnvSchema = Schema.Struct({
  args: Schema.Record(Schema.String, Schema.Unknown),
  globals: Schema.Record(Schema.String, Schema.Unknown),
});

/** Whether `u` is a component prepared by `headlessStory` or `componentStory`. */
export const isStoryComponent = (u: unknown): u is StoryComponent =>
  Predicate.hasProperty(u, StoryComponentTypeId);

/**
 * Prepares a headless component for Storybook. Controls edit its props, and
 * `view` draws its parts as a consumer would, with the render's args and
 * toolbar globals at hand. Its events are the story's actions.
 */
export function headlessStory<H extends Component.Headless.Any>(
  component: H,
  view: (
    h: Html.Tags<never>,
    parts: Component.Headless.Parts<H>,
    story: StoryEnv,
  ) => View.Content<never>,
): StoryComponent<Component.Props<H>> {
  type Props = Component.Props<H>;

  // SAFETY: `H` is a headless component of these props and parts; the alias only names them.
  const headless = component as Component.Headless<Props, unknown, Component.Headless.Parts<H>>;

  const Host = Html.component({
    name: `${headless.definition.name}Story`,
    props: Schema.Struct({ props: headless.props, story: StoryEnvSchema }),
    model: Schema.Void,
    message: Schema.Never,
  }).make({
    init: () => undefined,
    update: () => undefined,
    view: (h) =>
      headless(h, {
        props: h.props.props,
        view: (parts) => view(h, parts, h.props.story),
      }),
  });

  return {
    [StoryComponentTypeId]: StoryComponentTypeId,
    name: headless.definition.name,
    props: headless.props,
    target: headless.definition,
    mount: (props, env, container) =>
      Effect.map(
        BrowserHost.mountEffect(Host, { props, story: env }, container, { head: false }),
        (root): UpdateStory<Props> =>
          (props, env) =>
            root.setProps({ props, story: env }),
      ),
  };
}

/** Options of `componentStory`. */
export interface ComponentStoryOptions {
  /**
   * The component whose events are the story's actions, for a wrapper that
   * renders the component under story. Defaults to the component itself.
   */
  readonly target?: { readonly definition: Component.Definition.Any } | undefined;
}

/**
 * Prepares an HTML component for Storybook. Controls edit its props, and
 * arg changes reach it as new props without a remount. Services it needs
 * come from `parameters.effect.layer`.
 */
export function componentStory<
  Name extends string,
  Props,
  Model,
  Message,
  Events,
  R,
  V extends View.Elements,
>(
  component: Component.Members<Name, Props, Model, Message, Events, R, V, any> &
    BrowserHost.HtmlRoot<V>,
  options?: ComponentStoryOptions,
): StoryComponent<Props> {
  return {
    [StoryComponentTypeId]: StoryComponentTypeId,
    name: component.definition.name,
    props: component.props,
    target: options?.target?.definition ?? component.definition,
    mount: (props, _env, container) =>
      Effect.map(
        BrowserHost.mountEffect(component, Effect.succeed(props), container, { head: false }),
        (root): UpdateStory<Props> =>
          (props) =>
            root.setProps(props),
      ),
  };
}

/** The elements a case's component renders, as `BrowserCase.mount` reads them. */
type ElementsOf<C> = C extends { readonly "~V"?: infer V } ? V : never;

/** A case of an HTML component, which a browser can mount. */
type HtmlCase<C extends Case.AnyComponent> = Case.Case<C, any> & {
  readonly component: BrowserHost.HtmlRoot<ElementsOf<C>>;
};

const caseComponents = new WeakMap<Case.Case<any, any>, StoryComponent>();

/**
 * The story component of a case. The same case gives the same story
 * component, so a render with new args updates the mount.
 */
function caseComponent(testCase: Case.Case<any, any>): StoryComponent {
  const known = caseComponents.get(testCase);

  if (known !== undefined) return known;

  const component: Component.Members<string, unknown, unknown, unknown, unknown, unknown, any, any> =
    testCase.component;

  const made: StoryComponent = {
    [StoryComponentTypeId]: StoryComponentTypeId,
    name: component.definition.name,
    props: component.props,
    target: component.definition,
    mount: (props, _env, container) =>
      Effect.map(
        BrowserCase.mount({ ...testCase, props }, container),
        (root): UpdateStory<unknown> =>
          (props) =>
            // SAFETY: `BrowserCase.mount` types the root without its props; they are the component's.
            (root.setProps as (props: unknown) => void)(props),
      ),
  };

  caseComponents.set(testCase, made);

  return made;
}

/**
 * A story that shows a case: its args start from the case's props, and the
 * component mounts from the case's Model, sends its messages and gets its
 * Layer. Controls then edit the props without a remount. Throws for a case
 * whose props are an Effect, which Controls could not edit.
 */
export function caseStory<C extends Case.AnyComponent>(
  testCase: HtmlCase<C>,
): StoryObj<Component.Props<C>> {
  const props: unknown = testCase.props;

  if (Effect.isEffect(props)) throw new Error(`${testCase.name} has Effect props.`);

  // SAFETY: a case's props are the component's props or an Effect of them, ruled out above, so these are a story's args.
  return { args: props, parameters: { effect: { case: testCase } } } as StoryObj<
    Component.Props<C>
  >;
}

/**
 * The story component a story mounts: its case's, or else a `component`
 * made with `headlessStory` or `componentStory`.
 */
export function storyComponentOf(
  component: unknown,
  parameters: Parameters,
): StoryComponent | undefined {
  const testCase = effectParameters(parameters).case;

  if (testCase !== undefined) return caseComponent(testCase);

  return isStoryComponent(component) ? component : undefined;
}
