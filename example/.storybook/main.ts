import { defineMain } from "@makhbeth/storybook-effect-ui/node";

export default defineMain({
  framework: { name: "@makhbeth/storybook-effect-ui", options: {} },
  core: { disableTelemetry: true, disableWhatsNewNotifications: true },
  stories: ["../src/**/*.stories.ts"],
});
