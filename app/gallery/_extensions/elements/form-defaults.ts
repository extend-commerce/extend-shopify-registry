const explicitProps = new WeakMap<object, Set<string>>();

/**
 * Remembers that code or the user set a prop. A `defaultValue`, `defaultChecked` or `defaultSelected` applies only
 * until then, and an empty string is a real value once it was set. A module-level map is used because a subclass's
 * own fields do not exist yet when the base class adopts a prop that was set before the element upgraded.
 */
export function markExplicit(element: object, name: string): void {
  const names = explicitProps.get(element) ?? new Set<string>();
  names.add(name);
  explicitProps.set(element, names);
}

export function isExplicit(element: object, name: string): boolean {
  return explicitProps.get(element)?.has(name) ?? false;
}
