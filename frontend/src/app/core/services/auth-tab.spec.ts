import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { AuthTabService } from './auth-tab';
import { AuthLifecycleService } from './auth-lifecycle.service';
import { SessionStorageUnavailableError, getAuthErrorMessage } from '../utils/auth-error';
import { AuthStore } from '../stores/auth.store';

describe('AuthTabService', () => {
  const key = 'auth-practice-session-revision';
  const lockName = 'auth-practice-session-lock';

  let service: AuthTabService;

  let channel: EventTarget & {
    postMessage: ReturnType<typeof vi.fn>;
    close: ReturnType<typeof vi.fn>;
  };

  let clearSession: ReturnType<typeof vi.fn>;
  let invalidate: ReturnType<typeof vi.fn>;
  let request: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    localStorage.removeItem(key);

    clearSession = vi.fn();
    invalidate = vi.fn();

    channel = Object.assign(new EventTarget(), {
      postMessage: vi.fn(),
      close: vi.fn(),
    });

    vi.stubGlobal('BroadcastChannel', class {
      constructor() {
        return channel;
      }
    });

    request = vi.fn(async (
      _name: string,
      _options: LockOptions,
      callback: () => Promise<unknown>,
    ) => callback());

    vi.stubGlobal(
      'navigator',
      Object.create(navigator, {
        locks: {
          value: { request },
          configurable: true,
        },
      }),
    );

    TestBed.configureTestingModule({
      providers: [
        {
          provide: AuthStore,
          useValue: { clearSession },
        },
        {
          provide: AuthLifecycleService,
          useValue: { invalidate },
        },
      ],
    });

    service = TestBed.inject(AuthTabService);
  });

  afterEach(() => {
    TestBed.resetTestingModule();

    localStorage.removeItem(key);

    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('persists logout intent and clears it on a new revision', () => {
    service.publishSessionChange(true);
    expect(service.pendingLogout).toMatch(/^logout:[a-f0-9-]+$/);
    expect(localStorage.getItem(key)).toBe(service.pendingLogout);
    localStorage.setItem(key, 'confirmed');
    window.dispatchEvent(new StorageEvent('storage', { key }));
    expect(service.pendingLogout).toBeNull();
    expect(clearSession).toHaveBeenCalledOnce();
  });

  it('clears the current identity when reading browser storage fails', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    expect(() => service.assertCurrentSession()).toThrow(SessionStorageUnavailableError);
    expect(invalidate).toHaveBeenCalledOnce();
    expect(clearSession).toHaveBeenCalledOnce();
    expect(() => service.assertCurrentSession()).toThrow(SessionStorageUnavailableError);
    expect(clearSession).toHaveBeenCalledOnce();
  });

  it('explains how to recover when storage is unavailable', () => {
    expect(getAuthErrorMessage(new SessionStorageUnavailableError(), 'login'))
      .toContain('Allow site storage');
  });

  describe('Session synchronization', () => {
    it('publishes only a session revision and a change notification', () => {
      service.publishSessionChange();

      const revision = localStorage.getItem(key);

      expect(revision).toBeTruthy();

      expect(channel.postMessage).toHaveBeenCalledWith({
        type: 'SESSION_CHANGED',
      });

      expect(() =>
        service.assertCurrentSession(),
      ).not.toThrow();

      expect(clearSession).not.toHaveBeenCalled();

      service.publishSessionChange();

      expect(localStorage.getItem(key)).not.toBe(revision);
    });

    it('invalidates a changed revision on broadcast once', () => {
      localStorage.setItem(key, 'external');

      channel.dispatchEvent(new Event('message'));
      channel.dispatchEvent(new Event('message'));

      expect(invalidate).toHaveBeenCalledTimes(1);
      expect(clearSession).toHaveBeenCalledTimes(1);
    });

    it('ignores unrelated storage changes', () => {
      localStorage.setItem(key, 'external');

      window.dispatchEvent(
        new StorageEvent('storage', {
          key: 'unrelated',
        }),
      );

      expect(clearSession).not.toHaveBeenCalled();
    });

    it('synchronizes relevant storage changes', () => {
      localStorage.setItem(key, 'external');

      window.dispatchEvent(
        new StorageEvent('storage', { key }),
      );

      expect(invalidate).toHaveBeenCalledTimes(1);
      expect(clearSession).toHaveBeenCalledTimes(1);
    });

    it('synchronizes when storage is cleared', () => {
      service.publishSessionChange();

      localStorage.removeItem(key);

      window.dispatchEvent(
        new StorageEvent('storage', {
          key: null,
        }),
      );

      expect(clearSession).toHaveBeenCalledTimes(1);
    });

    it('rejects a stale session and invalidates it', () => {
      localStorage.setItem(key, 'external');

      expect(() =>
        service.assertCurrentSession(),
      ).toThrow(
        'Session changed in another browser tab',
      );

      expect(invalidate).toHaveBeenCalledTimes(1);
      expect(clearSession).toHaveBeenCalledTimes(1);
    });
  });

  describe('Exclusive locking', () => {
    it('requests an exclusive lock only on subscription', async () => {
      const operation = vi.fn(() => of('result'));

      const result = service.runExclusive(operation);

      expect(request).not.toHaveBeenCalled();
      expect(operation).not.toHaveBeenCalled();

      await expect(
        firstValueFrom(result),
      ).resolves.toBe('result');

      expect(request).toHaveBeenCalledWith(
        lockName,
        expect.objectContaining({
          mode: 'exclusive',
          signal: expect.any(AbortSignal),
        }),
        expect.any(Function),
      );

      expect(operation).toHaveBeenCalledTimes(1);
    });

    it('waits for the operation to complete before releasing the lock', async () => {
      const operation = new Subject<number>();

      let completed = false;

      const result = firstValueFrom(
        service.runExclusive(() => operation),
      ).then(value => {
        completed = true;
        return value;
      });

      operation.next(1);

      await Promise.resolve();

      expect(completed).toBe(false);

      operation.next(2);
      operation.complete();

      await expect(result).resolves.toBe(2);
    });

    it('rejects a changed revision while waiting for a lock', async () => {
      request.mockImplementationOnce(
        async (_name, _options, callback) => {
          localStorage.setItem(key, 'external');

          return callback();
        },
      );

      const operation = vi.fn(() => of('result'));

      await expect(
        firstValueFrom(
          service.runExclusive(operation),
        ),
      ).rejects.toThrow(
        'Session changed in another browser tab',
      );

      expect(operation).not.toHaveBeenCalled();
      expect(clearSession).toHaveBeenCalledTimes(1);
    });

    it('fails closed when Web Locks are unavailable', async () => {
      vi.stubGlobal(
        'navigator',
        Object.create(navigator, {
          locks: {
            value: undefined,
            configurable: true,
          },
        }),
      );

      const operation = vi.fn(() => of('result'));

      await expect(
        firstValueFrom(
          service.runExclusive(operation),
        ),
      ).rejects.toThrow(
        'Cross-tab session locking is unavailable',
      );

      expect(operation).not.toHaveBeenCalled();
    });

    it('aborts lock acquisition after 30 seconds', async () => {
      vi.useFakeTimers();

      request.mockImplementationOnce(
        (_name, options: LockOptions) =>
          new Promise((_resolve, reject) => {
            options.signal!.addEventListener(
              'abort',
              () => reject(options.signal!.reason),
              { once: true },
            );
          }),
      );

      const operation = vi.fn(() => of('result'));

      const assertion = expect(
        firstValueFrom(
          service.runExclusive(operation),
        ),
      ).rejects.toMatchObject({
        name: 'AbortError',
      });

      await vi.advanceTimersByTimeAsync(30_000);

      await assertion;

      expect(operation).not.toHaveBeenCalled();
      expect(vi.getTimerCount()).toBe(0);
    });

    it('clears the timeout and propagates operation errors', async () => {
      vi.useFakeTimers();

      await expect(
        firstValueFrom(
          service.runExclusive(() =>
            throwError(
              () => new Error('operation failed'),
            ),
          ),
        ),
      ).rejects.toThrow('operation failed');

      expect(vi.getTimerCount()).toBe(0);
    });
  });

  describe('Lifecycle cleanup', () => {
    it('removes listeners and closes the channel on destruction', () => {
      TestBed.resetTestingModule();

      expect(channel.close).toHaveBeenCalledTimes(1);

      localStorage.setItem(key, 'external');

      channel.dispatchEvent(new Event('message'));

      window.dispatchEvent(
        new StorageEvent('storage', { key }),
      );

      expect(clearSession).not.toHaveBeenCalled();
      expect(invalidate).not.toHaveBeenCalled();
    });
  });
});