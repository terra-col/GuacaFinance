/**
 * A signal that aborts after `ms`, or as soon as `parent` does. `AbortSignal.any` with
 * `AbortSignal.timeout` is not used on purpose: Node holds the timeout signal weakly there, and
 * when it is garbage-collected first its timer never fires, so a slow model was waited for in
 * full. Here the timer is an ordinary one, held until `done()` clears it.
 */
export function deadline(ms: number, parent?: AbortSignal): { signal: AbortSignal; done: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException("Se acabó el tiempo.", "TimeoutError")), ms);
  const follow = () => controller.abort(parent?.reason);
  if (parent?.aborted) follow();
  else parent?.addEventListener("abort", follow, { once: true });
  return {
    signal: controller.signal,
    done: () => {
      clearTimeout(timer);
      parent?.removeEventListener("abort", follow);
    },
  };
}
