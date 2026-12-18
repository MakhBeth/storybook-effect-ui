import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

/** A greeting's messages. */
export const HelloMessage = UiSchema.TaggedEnum({ ClickedHello: {} });

/** A button that greets `name` and counts its clicks. */
export const Hello = Html.component({
  name: "Hello",
  props: Schema.Struct({ name: Schema.String }),
  model: Schema.Struct({ clicks: Schema.Finite }),
  message: HelloMessage,
}).make({
  init: () => ({ clicks: 0 }),
  update: ($) => $.evolve({ clicks: $.model.clicks + 1 }),
  view: (h, model) =>
    h.div(
      h.button.on("click", HelloMessage.ClickedHello()).children(`Hello, ${h.props.name}!`),
      h.p(`Clicked ${model.clicks} times`),
    ),
});
