import { inject, vi, type MockInstance } from "vitest";

import type { ExtensionHostEvents } from "../apis/extension-stand-in-settings";
import { createExtensionSession, type ExtensionSession } from "../runtime/extension-preview-session";
import { resolveExtensionRun, type ExtensionScenario, type ResolvedExtensionRun } from "./extension-scenario";

type StandInShopify = { query: (queryText: string, options?: { variables?: unknown }) => Promise<unknown> };

function hasQuery(value: unknown): value is StandInShopify {
  return typeof value === "object" && value !== null && "query" in value && typeof value.query === "function";
}

function readShopify(): StandInShopify {
  const shopify: unknown = Reflect.get(window, "shopify");
  if (!hasQuery(shopify)) throw new Error("The session installed no shopify.query.");
  return shopify;
}

export interface StartedTemplate {
  mount: HTMLElement;
  session: ExtensionSession;
  run: ResolvedExtensionRun;
  /** Every `fetch` the extension made, with its init. The app server's own requests included. */
  fetchSpy: MockInstance<typeof window.fetch>;
  /** Every `shopify.query` the extension made: the query text and its options. */
  querySpy: MockInstance<StandInShopify["query"]>;
}

/**
 * Runs the unmodified bundle of a template's first target against one gallery state, in jsdom. `change` edits the
 * resolved run before the extension starts, so a test can leave the scenario's own settings out or slow one answer.
 */
export async function startTemplate(scenario: ExtensionScenario, stateKey: string, change: (run: ResolvedExtensionRun) => void = () => {}): Promise<StartedTemplate> {
  const baseUrl = inject("extensionFixtureBundleUrls")[scenario.name];
  if (!baseUrl) throw new Error(`The global setup built no bundle for ${scenario.name}.`);
  const target = scenario.targets[0];
  if (!target) throw new Error(`The scenario ${scenario.name} has no targets.`);
  const run = resolveExtensionRun(scenario, stateKey);
  change(run);
  const hostEvents: ExtensionHostEvents = { showToast: vi.fn(() => () => {}), closeModal: vi.fn(), navigate: vi.fn() };
  const session = createExtensionSession({ scope: window, run, hostEvents, entryBaseUrl: baseUrl, loadModule: (url) => import(/* @vite-ignore */ url) });
  const fetchSpy = vi.spyOn(window, "fetch");
  const querySpy = vi.spyOn(readShopify(), "query");
  const mount = document.createElement("div");
  document.body.append(mount);
  await session.runTarget(target, mount);
  return { mount, session, run, fetchSpy, querySpy };
}

export function readTexts(mount: ParentNode, selector = "s-text, s-heading"): string[] {
  return [...mount.querySelectorAll(selector)].map((element) => element.textContent?.trim() ?? "");
}

export function findButton(mount: ParentNode, label: string): HTMLElement {
  const button = [...mount.querySelectorAll<HTMLElement>("s-button")].find((candidate) => candidate.textContent?.trim() === label);
  if (!button) throw new Error(`No button says ${label}`);
  return button;
}

/** What a Preact prop became on an element: a property when the element has one, else an attribute. */
export function readProp(element: Element, name: string): unknown {
  return name in element ? Reflect.get(element, name) : element.getAttribute(name);
}
