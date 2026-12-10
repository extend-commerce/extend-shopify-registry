// @vitest-environment jsdom
import { act, useRef, type ReactElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useElementId, useWcEvent, useWcProperty } from "./use-wc";

type TestElement = HTMLElement & { value?: unknown; checked?: unknown };

let nextTagNumber = 0;

function createUndefinedTagName(): string {
  nextTagNumber += 1;
  return `s-test-field-${nextTagNumber}`;
}

function defineElement(tagName: string): void {
  customElements.define(tagName, class extends HTMLElement {});
}

async function flushDefinition(tagName: string): Promise<void> {
  await act(async () => {
    await customElements.whenDefined(tagName);
  });
}

function PropertyProbe({
  tagName,
  propertyName,
  value,
}: {
  tagName: string;
  propertyName: string;
  value: unknown;
}): ReactElement {
  const ref = useRef<TestElement>(null);
  useWcProperty(ref, tagName, propertyName, value);
  const Tag = tagName as "div";
  return <Tag ref={ref as React.RefObject<HTMLDivElement>} data-testid="probe" />;
}

function TypedShopifyFieldProbe({ value }: { value: string }): ReactElement {
  const ref = useRef<HTMLElementTagNameMap["s-text-field"]>(null);
  useWcProperty(ref, "s-text-field", "value", value);
  return <s-text-field ref={ref} label="Name" data-testid="probe" />;
}

function EventProbe({
  tagName,
  eventName,
  onEvent,
}: {
  tagName: string;
  eventName: string;
  onEvent: (event: Event) => void;
}): ReactElement {
  const ref = useRef<TestElement>(null);
  useWcEvent(ref, eventName, onEvent);
  const Tag = tagName as "div";
  return <Tag ref={ref as React.RefObject<HTMLDivElement>} data-testid="probe" />;
}

describe("web component hooks", () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  function findProbe(): TestElement {
    const probe = container.querySelector<TestElement>("[data-testid=probe]");
    if (!probe) throw new Error("Probe element was not rendered");
    return probe;
  }

  describe("useWcProperty", () => {
    it("delivers a property set before the element is defined once it is defined", async () => {
      const tagName = createUndefinedTagName();
      await act(async () => {
        root.render(<PropertyProbe tagName={tagName} propertyName="value" value="Ayumu" />);
      });

      expect(findProbe().value).toBeUndefined();

      defineElement(tagName);
      await flushDefinition(tagName);

      expect(findProbe().value).toBe("Ayumu");
    });

    it("sets the property straight away when the element is already defined", async () => {
      const tagName = createUndefinedTagName();
      defineElement(tagName);

      await act(async () => {
        root.render(<PropertyProbe tagName={tagName} propertyName="checked" value={true} />);
      });
      await flushDefinition(tagName);

      expect(findProbe().checked).toBe(true);
    });

    it("passes array and object values through untouched", async () => {
      const tagName = createUndefinedTagName();
      defineElement(tagName);
      const selected = ["draft", "active"];

      await act(async () => {
        root.render(<PropertyProbe tagName={tagName} propertyName="values" value={selected} />);
      });
      await flushDefinition(tagName);

      expect((findProbe() as { values?: unknown }).values).toBe(selected);
    });

    it("updates the property when the value changes", async () => {
      const tagName = createUndefinedTagName();
      defineElement(tagName);
      await act(async () => {
        root.render(<PropertyProbe tagName={tagName} propertyName="value" value="first" />);
      });
      await flushDefinition(tagName);

      await act(async () => {
        root.render(<PropertyProbe tagName={tagName} propertyName="value" value="second" />);
      });
      await flushDefinition(tagName);

      expect(findProbe().value).toBe("second");
    });

    it("does not touch the element when it unmounts before the element is defined", async () => {
      const tagName = createUndefinedTagName();
      await act(async () => {
        root.render(<PropertyProbe tagName={tagName} propertyName="value" value="late" />);
      });
      const probe = findProbe();

      act(() => root.unmount());
      defineElement(tagName);
      await customElements.whenDefined(tagName);

      expect(probe.value).toBeUndefined();
      root = createRoot(container);
    });
  });

  describe("with Shopify's typed s-* elements", () => {
    it("fills an s-text-field once Shopify's script defines it", async () => {
      await act(async () => {
        root.render(<TypedShopifyFieldProbe value="Hirano" />);
      });
      expect(findProbe().value).toBeUndefined();

      defineElement("s-text-field");
      await flushDefinition("s-text-field");

      expect(findProbe().value).toBe("Hirano");
    });
  });

  describe("useWcEvent", () => {
    it("calls the handler for a lowercase event name that React would not map", async () => {
      const tagName = createUndefinedTagName();
      const onEvent = vi.fn();
      await act(async () => {
        root.render(<EventProbe tagName={tagName} eventName="nextpage" onEvent={onEvent} />);
      });

      findProbe().dispatchEvent(new Event("nextpage"));

      expect(onEvent).toHaveBeenCalledTimes(1);
    });

    it("calls the latest handler without re-subscribing", async () => {
      const tagName = createUndefinedTagName();
      const firstHandler = vi.fn();
      const secondHandler = vi.fn();
      await act(async () => {
        root.render(<EventProbe tagName={tagName} eventName="change" onEvent={firstHandler} />);
      });
      const probe = findProbe();
      await act(async () => {
        root.render(<EventProbe tagName={tagName} eventName="change" onEvent={secondHandler} />);
      });

      probe.dispatchEvent(new Event("change"));

      expect(firstHandler).not.toHaveBeenCalled();
      expect(secondHandler).toHaveBeenCalledTimes(1);
    });

    it("stops listening once the component unmounts", async () => {
      const tagName = createUndefinedTagName();
      const onEvent = vi.fn();
      await act(async () => {
        root.render(<EventProbe tagName={tagName} eventName="previouspage" onEvent={onEvent} />);
      });
      const probe = findProbe();

      act(() => root.unmount());
      probe.dispatchEvent(new Event("previouspage"));

      expect(onEvent).not.toHaveBeenCalled();
      root = createRoot(container);
    });
  });
});

describe("useElementId", () => {
  let container: HTMLDivElement;
  let root: Root;

  function IdProbe(): ReactElement {
    return <span data-testid="probe" id={useElementId("sort-menu")} />;
  }

  beforeEach(() => {
    (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement("div");
    document.body.append(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
  });

  it("gives each instance its own id, made of plain characters a selector can use", () => {
    act(() => root.render(<><IdProbe /><IdProbe /></>));

    const [first, second] = [...container.querySelectorAll("[data-testid=probe]")].map((element) => element.id);

    expect(first).not.toBe(second);
    expect(first).toMatch(/^sort-menu-[A-Za-z0-9_-]+$/);
  });
});
