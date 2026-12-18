import { Case } from "effect/ui/testing";
import { Hello, HelloMessage } from "./hello.ts";

/** The states of the greeting: a test can mount them, and so can a story. */
export const HelloCases = Case.make(Hello, {
  world: { props: { name: "World" } },
  fromModel: { props: { name: "World" }, model: { clicks: 3 } },
  fromMessages: {
    props: { name: "World" },
    messages: [HelloMessage.ClickedHello(), HelloMessage.ClickedHello()],
  },
});
