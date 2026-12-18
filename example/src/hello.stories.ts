import { caseStory, type Meta } from "@makhbeth/storybook-effect-ui";
import { HelloCases } from "./hello.cases.ts";

const meta: Meta = { title: "Hello" };

export default meta;

/** Starts as the component's `init` leaves it. */
export const World = caseStory(HelloCases.world);

/** Starts from the case's Model. */
export const FromModel = caseStory(HelloCases.fromModel);

/** Starts by sending the case's messages. */
export const FromMessages = caseStory(HelloCases.fromMessages);
