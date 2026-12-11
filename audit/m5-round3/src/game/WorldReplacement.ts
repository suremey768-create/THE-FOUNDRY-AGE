import type { Group, Object3D } from 'three';
export { disposeResource, ownResource, ownInstancedMesh } from './OwnedResources.ts';

/** Concrete two-phase replacement boundary shared by world/grid/view participants. */
export interface PreparedWorldChange {
  commit(): void;
  rollback(): void;
  /** Release the superseded resources on success, or candidate resources on failure. */
  dispose(): void;
}

/** Attempt every cleanup, including after another resource/listener throws. */
export function disposeAll(actions: readonly (() => void)[]): void {
  const errors: unknown[] = [];
  for (const action of actions) { try { action(); } catch (error) { errors.push(error); } }
  if (errors.length) throw new AggregateError(errors, 'Resource cleanup reported errors.');
}

export function disposeWorldChanges(changes: readonly PreparedWorldChange[]): unknown[] {
  const errors: unknown[] = [];
  for (const change of changes) { try { change.dispose(); } catch (error) { errors.push(error); } }
  return errors;
}

/** Normal attachment delivers Three.js events. Rollback restores the exact owned
 * parent/children state directly: re-firing a failing listener cannot undo a swap.
 */
export function prepareSceneSwap(group: Group, previous: readonly Object3D[], next: readonly Object3D[]) {
  const children = [...group.children];
  return {
    commit: () => {
      for (const child of next) group.add(child);
      for (const child of previous) group.remove(child);
    },
    rollback: () => {
      for (const child of next) detachOwnedChild(child);
      for (const child of group.children) if (!children.includes(child) && child.parent === group) child.parent = null;
      for (const child of children) {
        if (child.parent && child.parent !== group) {
          const siblings = child.parent.children, index = siblings.indexOf(child);
          if (index >= 0) siblings.splice(index, 1);
        }
        child.parent = group;
      }
      group.children.splice(0, group.children.length, ...children);
    },
  };
}

/** Repair ownership without invoking more scene listeners during rollback/reset. */
export function detachOwnedChild(child: Object3D): void {
  if (child.parent) {
    const siblings = child.parent.children, index = siblings.indexOf(child);
    if (index >= 0) siblings.splice(index, 1);
  }
  child.parent = null;
}

/** The commit point is AFTER every participant activates. Before it, roll back
 * all attempted participants. After it, cleanup errors are diagnostics, never an
 * activation failure; callers must still reset history/construction for the new map.
 */
export function commitWorldChanges(changes: readonly PreparedWorldChange[], committedState: () => void = () => {}): { cleanupErrors: unknown[] } {
  const attempted: PreparedWorldChange[] = [];
  try {
    for (const change of changes) { attempted.push(change); change.commit(); }
  } catch (error) {
    const secondary: unknown[] = [];
    for (const change of attempted.reverse()) { try { change.rollback(); } catch (failure) { secondary.push(failure); } }
    secondary.push(...disposeWorldChanges(changes));
    if (secondary.length) throw new AggregateError([error, ...secondary], `World activation failed: ${error instanceof Error ? error.message : String(error)}. Rollback/cleanup also reported errors.`);
    throw error;
  }
  // Core state is applied before any old-resource disposal can notify observers.
  // This callback must contain only application-owned state mutation.
  const cleanupErrors: unknown[] = [];
  try { committedState(); } catch (error) { cleanupErrors.push(error); }
  cleanupErrors.push(...disposeWorldChanges(changes));
  return { cleanupErrors };
}

/** Notifications and cleanup are independent after commit. Keep diagnostics
 * available to the caller even if another notification fails. */
export function collectDiagnostics(actions: readonly (() => void)[], errors: unknown[]): void {
  for (const action of actions) { try { action(); } catch (error) { errors.push(error); } }
}
