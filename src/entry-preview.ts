import { render, renderToCanvas } from "./render.ts";
import { argTypesEnhancer } from "./schema-arg-types.ts";

export { render, renderToCanvas };

/** Marks stories as rendered by the Effect UI renderer. */
export const parameters = { renderer: "effect-ui" };

/** Derives Controls from each story component's props Schema. */
export const argTypesEnhancers = [argTypesEnhancer];
