import { caseStory, type Meta } from "@makhbeth/storybook-effect-ui";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Case } from "effect/ui/testing";

const GreetingMessage = UiSchema.TaggedEnum({ ClickedGreeting: {} });

const Greeting = Html.component({
  name: "Greeting",
  props: Schema.Struct({ name: Schema.String }),
  model: Schema.Struct({ clicks: Schema.Finite }),
  message: GreetingMessage,
}).make({
  init: () => ({ clicks: 0 }),
  update: ($) => $.evolve({ clicks: $.model.clicks + 1 }),
  view: (h, model) =>
    h.button
      .on("click", GreetingMessage.ClickedGreeting())
      .children(`Hello, ${h.props.name}! Clicked ${model.clicks} times`),
});

const GreetingCases = Case.make(Greeting, {
  fromModel: { props: { name: "World" }, model: { clicks: 3 } },
  fromMessages: { props: { name: "World" }, messages: [GreetingMessage.ClickedGreeting()] },
});

const meta: Meta = { title: "Greeting" };

export default meta;

export const FromModel = caseStory(GreetingCases.fromModel);

export const FromMessages = caseStory(GreetingCases.fromMessages);
