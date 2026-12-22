import { render, renderToCanvas } from "./render.ts";
import { argTypesEnhancer } from "./schema-arg-types.ts";

export { render, renderToCanvas };

/** Marks stories as rendered by the Effect UI renderer, and draws them in docs pages without an iframe. */
export const parameters = { renderer: "effect-ui", docs: { story: { inline: true } } };

/** Derives Controls from each story component's props Schema. */
export const argTypesEnhancers = [argTypesEnhancer];
