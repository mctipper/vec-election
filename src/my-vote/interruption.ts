/** Watches for whatever means an animation should be given up on. */

export interface Interruption {
  /** Resolves at the first interruption, and never otherwise. */
  readonly happened: Promise<void>;
  readonly occurred: boolean;
  /** Interrupts now, for a reason that is not watched for here. */
  interrupt(): void;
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

  /** Records the interruption and releases whoever is waiting. Safe to repeat. */
  const interrupt = (): void => {
    occurred = true;
    resolve();
  };
  /** Ignores a resize event that leaves the window as it was. */
  const onResize = (): void => {
    if (`${innerWidth}x${innerHeight}` !== size) interrupt();
  };
  /** Only hiding counts: coming back into view disturbs nothing. */
  const onVisibility = (): void => {
    if (document.hidden) interrupt();
  };

  const timer = setTimeout(interrupt, limitMs);
  addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", onVisibility);

  return {
    happened,
    interrupt,
    /** Read live, so it is current however long ago the watch began. */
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
