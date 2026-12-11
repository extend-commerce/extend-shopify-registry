import { useEffect, useId, useRef, type RefObject } from "react";

// React 19 maps `onFoo` props on custom elements to a "Foo" event, but the s-*
// elements fire lowercase names ("nextpage", "change"), so listen directly.
export function useWcEvent<TElement extends HTMLElement>(
  ref: RefObject<TElement | null>,
  eventName: string,
  handler: (event: Event) => void,
): void {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const listener = (event: Event) => handlerRef.current(event);
    element.addEventListener(eventName, listener);
    return () => element.removeEventListener(eventName, listener);
  }, [ref, eventName]);
}

// Polaris elements break when React hands them `value`, `checked` or `values`
// before they upgrade (the script loads after hydration), so set those
// properties once the element is defined.
export function useWcProperty<TElement extends HTMLElement>(
  ref: RefObject<TElement | null>,
  tagName: string,
  propertyName: string,
  value: unknown,
): void {
  useEffect(() => {
    let isCancelled = false;
    customElements.whenDefined(tagName).then(() => {
      if (!isCancelled && ref.current) Reflect.set(ref.current, propertyName, value);
    });
    return () => {
      isCancelled = true;
    };
  }, [ref, tagName, propertyName, value]);
}

/**
 * An element id that is unique per component instance, for `commandFor`, `interestFor` and
 * `clickDelegate`. A fixed id breaks when a page holds two of the component.
 */
export function useElementId(name: string): string {
  return `${name}-${useId().replace(/[^A-Za-z0-9_-]/g, "")}`;
}
