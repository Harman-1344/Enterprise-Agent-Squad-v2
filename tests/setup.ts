import '@testing-library/jest-dom';

// jsdom does not implement IntersectionObserver, which motion's useInView
// (NumberTicker, Terminal) relies on. Provide a minimal no-op implementation
// so component tests can mount components that use it.
if (typeof globalThis.IntersectionObserver === 'undefined') {
  class IntersectionObserverStub {
    root = null;
    rootMargin = '';
    thresholds = [];
    observe() {}
    unobserve() {}
    disconnect() {}
    takeRecords() {
      return [];
    }
  }
  // @ts-expect-error assign minimal stub for jsdom
  globalThis.IntersectionObserver = IntersectionObserverStub;
}

if (typeof globalThis.ResizeObserver === 'undefined') {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  // @ts-expect-error assign minimal stub for jsdom
  globalThis.ResizeObserver = ResizeObserverStub;
}

// jsdom does not implement matchMedia. Individual tests may override this.
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  const listeners = new Map<string, Set<(event: MediaQueryListEvent) => void>>();
  window.matchMedia = ((query: string) => {
    const mql = {
      matches: false,
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
        if (!listeners.has(query)) listeners.set(query, new Set());
        listeners.get(query)!.add(listener);
      },
      removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
        listeners.get(query)?.delete(listener);
      },
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    };
    return mql as unknown as MediaQueryList;
  }) as typeof window.matchMedia;
}
