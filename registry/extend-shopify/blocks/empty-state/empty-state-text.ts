import { type EmptyStateResource } from "./empty-state-types";

export function toSentenceCase(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** The line under "Create your first ...": the resource's own description, or a plain one made from its name. */
export function readNothingYetDescription(resource: EmptyStateResource): string {
  return resource.description ?? `${toSentenceCase(resource.plural)} you create show up here`;
}
