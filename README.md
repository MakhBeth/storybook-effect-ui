# @makhbeth/storybook-effect-ui

A Storybook 11 framework for Effect UI components. It pairs Storybook's Vite
builder with a renderer that mounts components through `BrowserHost`, and it
builds stories from the `Case`s of `effect/ui/testing`, so a state written
once runs in a test and shows in Storybook.

This is a fork of
[`@fridgedoor/storybook-effect-ui`](https://github.com/jer-k/fridgedoor/tree/main/packages/storybook-effect-ui)
by Jeremy Kreutzbender. It adds `caseStory` and drops presets, args filled
from toolbar globals, data attributes on the story's wrapper and `fromCase`.

## Install

Use Node 22.12 or later. Install the framework and its peer dependencies in
your Storybook project.

```sh
pnpm add -D @makhbeth/storybook-effect-ui effect@^4.2.0 vite@^8.4.0 \
  storybook@^11.0.2 @storybook/builder-vite@^11.0.2
```

## Compatibility

The package check covers Effect 4.2.0, Storybook and builder-vite 11.0.2,
Vite 8.4.0 and TypeScript 7.0.2 with `skipLibCheck`. The unit tests and the
example run on Effect 4.2.1, Storybook 11.0.7 and Vite 8.4.4. Keep `storybook`
and `@storybook/builder-vite` on the same version when upgrading.

## Setup

Set the framework and story globs in `.storybook/main.ts`.

```ts
// .storybook/main.ts
import { defineMain } from "@makhbeth/storybook-effect-ui/node";

export default defineMain({
  framework: { name: "@makhbeth/storybook-effect-ui", options: {} },
  stories: ["../src/**/*.stories.ts"],
});
```

The framework preset also turns off the onboarding checklists, the
Interactions panel and the Backgrounds toolbar. Set
`core.disableWhatsNewNotifications` in the app's main config to turn off the
"what's new" notifications as well. Run `pnpm exec storybook dev -p 6006`
to start Storybook or `pnpm exec storybook build` to build the static site.

If your TypeScript project checks dependency declarations, Storybook's own
declarations also need React types. Add `@types/react` or enable
`skipLibCheck`.

## Writing stories

### From a Case

A `Case` is one state of a component, written as data: its props, and
optionally a Model to start from, messages to send and a Layer to provide.
`caseStory` turns one into a story.

```ts
// hello.cases.ts
import { Case } from "effect/ui/testing";
import { Hello, HelloMessage } from "./hello.ts";

export const HelloCases = Case.make(Hello, {
  world: { props: { name: "World" } },
  fromModel: { props: { name: "World" }, model: { clicks: 3 } },
  fromMessages: { props: { name: "World" }, messages: [HelloMessage.ClickedHello()] },
});
```

```ts
// hello.stories.ts
import { caseStory, type Meta } from "@makhbeth/storybook-effect-ui";
import { HelloCases } from "./hello.cases.ts";

const meta: Meta = { title: "Hello" };

export default meta;

export const World = caseStory(HelloCases.world);

export const FromModel = caseStory(HelloCases.fromModel);

export const FromMessages = caseStory(HelloCases.fromMessages);
```

The story's args start from the case's props. The component mounts with
`BrowserCase.mount`: it starts from the case's Model, receives the case's
messages in order and gets the case's Layer. The meta needs no `component`,
because Controls come from the props Schema of the case's component. A case
whose props are an Effect has no args for Controls to edit, so `caseStory`
throws for it.

The same cases run in tests with `HtmlPlay.fromCase`. The [example](example)
is a runnable Storybook with these three stories: run `pnpm storybook` from
the repository root.

### From a component

A meta's `component` comes from one of two helpers:

- `headlessStory(Component, view)` takes a headless component and a view of its
  parts. The view receives the render's args and toolbar globals.
- `componentStory(Component, { target })` takes an HTML component. Set `target`
  when it wraps the component under story, as an example or demo does.

```ts
import { headlessStory, type Meta, type StoryObj } from "@makhbeth/storybook-effect-ui";

const meta: Meta<MonthGridProps> = {
  title: "Calendar/Month",
  component: headlessStory(MonthGrid, (h, grid) => MonthMarkup(h, grid)),
  args: { month: "2026-11" },
  parameters: {
    effect: {
      eventArgs: { PressedDay: ({ day }) => ({ selectedDay: day }) },
    },
  },
};

export default meta;

export const Month: StoryObj<MonthGridProps> = {};
```

### Controls

Controls come from the props Schema's JSON Schema. Literal unions get radios or
selects, booleans and numbers get their own controls (numbers keep their
bounds), strings get text, and objects and arrays are edited as JSON. A string
prop that starts as a UTC timestamp gets a date control. Storybook revives
timestamp text as a `Date`, which a text control would show blank. The
renderer turns revived Dates and date-control milliseconds back into ISO text,
then decodes every prop through its Schema, or else through its canonical
JSON form. Invalid args show Storybook's error screen with `Cause.pretty`.

An arg change reaches the mounted component through `setProps`, so the
component is not remounted. A new story, component, Layer or `key` does
remount it.

### `parameters.effect`

| Option      | Purpose                                                                                                                |
| ----------- | ---------------------------------------------------------------------------------------------------------------------- |
| `case`      | The case the story shows. `caseStory` sets it.                                                                         |
| `layer`     | Services around the mount, given as a Layer or as a function of the args. A new Layer remounts the story.              |
| `key`       | A value computed from the args. A change of key remounts the story, for components that read props only in `init`.     |
| `actions`   | `"component"` (the default) logs the events of the first instance of the target. `"all"` logs every instance's events. |
| `eventArgs` | Arg updates by event tag. A controlled component then behaves as it would under a parent that owns its state.          |

Options set on a story are merged over the meta's.

## Actions and DevTools

The Actions panel logs events emitted by the target component. Set
`parameters.effect.actions` to `"all"` to see events from every mounted
component. Use `eventArgs` to turn events into updates to controlled props.

The renderer provides a `MessageLog` to each mount. That log reports `Failed`
entries to Storybook's error screen and sends the target's events to the
Actions panel. When the DevTools Vite plugin's overlay is on the page,
`BrowserHost` fans the same log out to DevTools as well. Both rely on Effect UI
APIs marked unstable, including `BrowserHost.mountEffect`, `BrowserCase.mount`,
`MessageLog` entries and the identity of `component.definition`. The framework
also uses unstable `storybook/internal` APIs for types and core events. Check
compatibility when upgrading either peer, including within the ranges
above.

## Develop

```sh
pnpm install
pnpm verify      # type check and unit tests
pnpm storybook   # the example, on http://127.0.0.1:6006
```

## Verify the npm package

`pnpm verify:package` packs the framework, lints the tarball, and uses npm to
install it in a temporary consumer where TypeScript, Storybook and Chromium
exercise it. The consumer runs only its own binaries and installs the Chromium
its own Playwright needs.

Pass an absolute `.tgz` path as the final argument to keep the verified tarball.
The preview server listens on port 6173. Set `CONSUMER_PORT` to use another
port, for example when two checkouts run the check at once.
