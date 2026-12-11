/** The canonical document is JSON data. Reject holes, non-finite values and
 * non-JSON programmatic objects before native stringify can silently change them.
 */
export function jsonDataIssue(value: unknown): string | undefined {
  const ancestors = new Set<object>();
  const visit = (part: unknown, path: string, depth: number): string | undefined => {
    if (part === null || typeof part === 'string' || typeof part === 'boolean') return;
    if (typeof part === 'number') return Number.isFinite(part) ? undefined : `${path}: Numbers must be finite.`;
    if (typeof part !== 'object') return `${path}: Values must be plain JSON data.`;
    if (depth > 100 || ancestors.has(part)) return `${path}: Cyclic or excessively nested data is unsupported.`;
    if (!Array.isArray(part) && Object.getPrototypeOf(part) !== Object.prototype && Object.getPrototypeOf(part) !== null) {
      return `${path}: Objects must be plain JSON records.`;
    }
    ancestors.add(part);
    if (Array.isArray(part)) {
      for (let i = 0; i < part.length; i++) {
        if (!Object.hasOwn(part, i)) return `${path}[${i}]: Missing array entries are not supported.`;
        const issue = visit(part[i], path, depth + 1); if (issue) return issue;
      }
    } else {
      for (const key of Object.keys(part)) {
        const descriptor = Object.getOwnPropertyDescriptor(part, key)!;
        if (!('value' in descriptor)) return `${path}.${key}: Accessor properties are not JSON data.`;
        const issue = visit(descriptor.value, `${path}.${key}`, depth + 1); if (issue) return issue;
      }
    }
    ancestors.delete(part);
  };
  return visit(value, '$', 0);
}
