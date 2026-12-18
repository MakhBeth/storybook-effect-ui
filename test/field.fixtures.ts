import { Effect, Schema } from "effect";
import { Command, UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";
import { Case } from "effect/ui/testing";

/** A field's messages. */
export const FieldMessage = UiSchema.TaggedEnum({
  Typed: { value: Schema.String },
  ClickedSave: {},
  CompletedSave: {},
});

/** Saves a field's value; a case's Layer decides how. */
export class SaveField extends Command.Service<SaveField>()(
  "@makhbeth/storybook-effect-ui/test/SaveField",
  { args: { value: Schema.String }, success: FieldMessage },
) {}

/** The props of a field. */
export const FieldProps = Schema.Struct({ label: Schema.String });

/** A field that shows its label, its value and how far saving got. */
export const Field = Html.component({
  name: "Field",
  props: FieldProps,
  model: Schema.Struct({ value: Schema.String, saved: Schema.Boolean }),
  message: FieldMessage,
}).make({
  init: () => ({ value: "", saved: false }),
  update: ($, message) =>
    FieldMessage.match(message, {
      Typed: ({ value }) => $.evolve({ value }),
      ClickedSave: () => $.run(SaveField.make({ value: $.model.value })),
      CompletedSave: () => $.evolve({ saved: true }),
    }),
  view: (h, model) =>
    h.p(
      `${h.props.label}|${model.value}|${
        model.saved ? "saved" : h.isRunning(SaveField) ? "saving" : "idle"
      }`,
    ),
});

const SavePending = SaveField.toLayer(() => Effect.never);

/** The states of a field that its stories show. */
export const FieldCases = Case.make(Field, {
  empty: { props: { label: "Email" }, layer: SavePending },
  saved: { props: { label: "Email" }, model: { value: "abc", saved: true }, layer: SavePending },
  saving: {
    props: { label: "Email" },
    messages: [FieldMessage.Typed({ value: "abc" }), FieldMessage.ClickedSave()],
    layer: SavePending,
  },
  fromEffect: { props: Effect.succeed({ label: "Email" }), layer: SavePending },
});
