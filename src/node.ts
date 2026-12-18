import type { BuilderOptions, StorybookConfigVite } from "@storybook/builder-vite";
import type {
  CompatibleString,
  StorybookConfig as StorybookConfigBase,
} from "storybook/internal/types";

type FrameworkName = CompatibleString<"@makhbeth/storybook-effect-ui">;

/** Options of the `@makhbeth/storybook-effect-ui` framework. */
export interface FrameworkOptions {
  readonly builder?: BuilderOptions;
}

/** The type of `.storybook/main.ts` with the `@makhbeth/storybook-effect-ui` framework. */
export type StorybookConfig = Omit<StorybookConfigBase, keyof StorybookConfigVite | "framework"> &
  StorybookConfigVite & {
    framework: FrameworkName | { name: FrameworkName; options: FrameworkOptions };
  };

/** Types a main config without changing it. */
export const defineMain = (config: StorybookConfig): StorybookConfig => config;
