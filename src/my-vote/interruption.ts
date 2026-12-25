/** Watches for whatever means an animation should be given up on. */

export interface Interruption {
  /** Resolves at the first interruption, and never otherwise. */
  readonly happened: Promise<void>;
  readonly occurred: boolean;
  /** Stops watching. */
  stop(): void;
}

/**
 * Interrupted when the window changes size, as positions already worked out are then wrong; when the
 * tab is hidden, where animations stand still; or after `limitMs`, should one never finish.
 */
export function watchForInterruption(limitMs: number): Interruption {
  const size = `${innerWidth}x${innerHeight}`;
  let occurred = false;
  let resolve: () => void = (): void => {};
  const happened = new Promise<void>((done: () => void): void => {
    resolve = done;
  });

  const interrupt = (): void => {
    occurred = true;
    resolve();
  };
  const onResize = (): void => {
    if (`${innerWidth}x${innerHeight}` !== size) interrupt();
  };
  const onVisibility = (): void => {
    if (document.hidden) interrupt();
  };

  const timer = setTimeout(interrupt, limitMs);
  addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", onVisibility);

  return {
    happened,
    get occurred(): boolean {
      return occurred;
    },
    stop(): void {
      clearTimeout(timer);
      removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
    },
  };
}
