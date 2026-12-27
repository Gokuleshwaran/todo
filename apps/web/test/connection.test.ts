import { afterEach, describe, expect, it, vi } from 'vitest';
import { isApiReachable, setApiReachable, subscribeApiReachable } from '../src/lib/connection';

afterEach(() => setApiReachable(true));

describe('connection store', () => {
  it('starts reachable and tells subscribers only about changes', () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeApiReachable(onChange);

    expect(isApiReachable()).toBe(true);
    setApiReachable(true);
    expect(onChange).not.toHaveBeenCalled();

    setApiReachable(false);
    setApiReachable(false);
    expect(isApiReachable()).toBe(false);
    expect(onChange).toHaveBeenCalledTimes(1);

    unsubscribe();
    setApiReachable(true);
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
