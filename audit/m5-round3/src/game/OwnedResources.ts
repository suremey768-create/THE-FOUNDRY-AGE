import * as THREE from 'three';

interface Disposable { dispose(): void; }
type Listener = (event: { type: string; target?: unknown }) => void;
interface ListenerResource extends Disposable {
  addEventListener(type: string, listener: Listener): void;
  removeEventListener(type: string, listener: Listener): void;
  hasEventListener(type: string, listener: Listener): boolean;
}
interface Ownership { errors: unknown[]; }
const owned = new WeakMap<object, Ownership>();

/** Register immediately after allocation, before external listeners/rendering.
 * Use public listener registration, without touching Three's dispatcher internals.
 * Listeners registered BEFORE ownership cannot be isolated retroactively.
 */
export function ownResource<T extends Disposable>(resource: T): T {
  if (owned.has(resource)) return resource;
  const record: Ownership = { errors: [] }; owned.set(resource, record);
  const events = resource as unknown as ListenerResource;
  if (typeof events.addEventListener === 'function') {
    const add = events.addEventListener.bind(resource), remove = events.removeEventListener.bind(resource), has = events.hasEventListener.bind(resource);
    const wrappers = new WeakMap<Listener, Listener>();
    events.addEventListener = (type, listener) => {
      if (type !== 'dispose') { add(type, listener); return; }
      let wrapper = wrappers.get(listener);
      if (!wrapper) {
        wrapper = event => { try { listener.call(resource, event); } catch (error) { record.errors.push(error); } };
        wrappers.set(listener, wrapper);
      }
      add(type, wrapper);
    };
    events.removeEventListener = (type, listener) => remove(type, type === 'dispose' ? wrappers.get(listener) ?? listener : listener);
    events.hasEventListener = (type, listener) => has(type, type === 'dispose' ? wrappers.get(listener) ?? listener : listener);
  }
  return resource;
}

export function ownInstancedMesh<T extends THREE.InstancedMesh>(mesh: T): T {
  ownResource(mesh); ownResource(mesh.instanceMatrix);
  if (mesh.instanceColor) ownResource(mesh.instanceColor);
  if (mesh.morphTexture) ownResource(mesh.morphTexture);
  return mesh;
}

export function disposeResource(resource: Disposable): void {
  const errors: unknown[] = [];
  const release = (part: Disposable, action = () => part.dispose()) => {
    try { action(); } catch (error) { errors.push(error); }
    const record = owned.get(part); if (record) errors.push(...record.errors.splice(0));
  };
  if (resource instanceof THREE.InstancedMesh) {
    // r187's native method is sequential; attempt every independently owned part.
    release(resource, () => THREE.Object3D.prototype.dispose.call(resource));
    release(resource.instanceMatrix);
    if (resource.instanceColor) release(resource.instanceColor);
    if (resource.morphTexture) { release(resource.morphTexture); resource.morphTexture = null; }
  } else release(resource);
  if (errors.length) throw new AggregateError(errors, 'Owned resource cleanup reported errors; every owned part was attempted.');
}
