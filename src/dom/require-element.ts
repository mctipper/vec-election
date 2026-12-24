/** Element lookup for the page entries, which cannot work with part of their markup missing. */

/** The element with this id and type. Throws if it is absent or something else, naming the id. */
export function requireElement<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type)) throw new Error(`Page markup: #${id} is missing or not a ${type.name}`);
  return element;
}
