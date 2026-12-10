/** Deep-freeze so any write to source data throws (modules run in strict mode). */
export function freeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    for (const v of Object.values(value as object)) freeze(v);
    Object.freeze(value);
  }
  return value;
}
