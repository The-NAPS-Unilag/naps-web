import '@testing-library/jest-dom';
import { beforeAll, afterEach, afterAll } from 'vitest';
import { server } from './mocks/server';

// Node 22+ ships its own global `localStorage` (experimental Web Storage).
// Without --localstorage-file it is a stub with no working methods, and on
// Node 25 it shadows jsdom's implementation, so `localStorage.clear()` throws.
// Install a small in-memory Storage whenever the global one is broken, so the
// suite behaves the same on Node 20, 22 and 25.
function installMemoryStorage(name: 'localStorage' | 'sessionStorage') {
  const current = (globalThis as Record<string, unknown>)[name] as Storage | undefined;
  if (current && typeof current.clear === 'function' && typeof current.getItem === 'function') {
    return;
  }
  const store = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key) => (store.has(String(key)) ? store.get(String(key))! : null),
    key: (index) => Array.from(store.keys())[index] ?? null,
    removeItem: (key) => {
      store.delete(String(key));
    },
    setItem: (key, value) => {
      store.set(String(key), String(value));
    },
  };
  Object.defineProperty(globalThis, name, { value: storage, configurable: true, writable: true });
  if (typeof window !== 'undefined' && window !== globalThis) {
    Object.defineProperty(window, name, { value: storage, configurable: true, writable: true });
  }
}

installMemoryStorage('localStorage');
installMemoryStorage('sessionStorage');

beforeAll(() => server.listen({ onUnhandledRequest: 'warn' }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
