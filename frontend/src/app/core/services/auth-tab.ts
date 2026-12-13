import {
  Injectable,
  inject,
  DestroyRef,
  signal,
} from '@angular/core';

import {
  Observable,
  defer,
  from,
  lastValueFrom,
} from 'rxjs';

import { SessionStorageUnavailableError } from '../utils/auth-error';
import { AuthStore } from '../stores/auth.store';
import { AuthLifecycleService } from './auth-lifecycle.service';

@Injectable({
  providedIn: 'root',
})
export class AuthTabService {
  private readonly store = inject(AuthStore);
  private readonly lifecycle = inject(AuthLifecycleService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly lockName = 'auth-practice-session-lock';
  private readonly channelName = 'auth-practice-session';
  private readonly revisionKey = 'auth-practice-session-revision';

  private readonly isBrowser =
    typeof window !== 'undefined';

  private readonly channel =
    this.isBrowser && typeof BroadcastChannel !== 'undefined'
      ? new BroadcastChannel(this.channelName)
      : null;

  private readonly revision = signal(this.readRevision());

  get pendingLogout(): string | null {
    const value = this.revision();
    return value?.startsWith('logout:') ? value : null;
  }

  constructor() {
    if (!this.isBrowser) {
      return;
    }

    const synchronize = () => {
      this.synchronizeSession();
    };

    const onStorage = (event: StorageEvent) => {
      if (
        event.key === this.revisionKey ||
        event.key === null
      ) {
        synchronize();
      }
    };

    this.channel?.addEventListener('message', synchronize);

    window.addEventListener('storage', onStorage);

    this.destroyRef.onDestroy(() => {
      this.channel?.removeEventListener(
        'message',
        synchronize
      );

      this.channel?.close();

      window.removeEventListener('storage', onStorage);
    });
  }

  runExclusive<T>(
    operation: () => Observable<T>
  ): Observable<T> {
    return defer(() => {
      if (!this.isBrowser || !navigator.locks) {
        throw new Error(
          'Cross-tab session locking is unavailable'
        );
      }

      const controller = new AbortController();

      const timer = setTimeout(() => {
        controller.abort();
      }, 30_000);

      const execution = navigator.locks.request(
        this.lockName,
        {
          mode: 'exclusive',
          signal: controller.signal,
        },
        async () => {
          clearTimeout(timer);

          this.assertCurrentSession();

          return lastValueFrom(operation());
        }
      );

      return from(
        execution.finally(() => clearTimeout(timer))
      );
    });
  }

  publishSessionChange(loggingOut = false): void {
    // One atomic write shares both the revision and logout intent.
    const revision = (loggingOut ? 'logout:' : '') + crypto.randomUUID();
    localStorage.setItem(this.revisionKey, revision);
    this.revision.set(revision);

    this.channel?.postMessage({
      type: 'SESSION_CHANGED',
    });
  }

  assertCurrentSession(): void {
    const changed = this.synchronizeSession();
    if (this.revision() === undefined) {
      throw new SessionStorageUnavailableError();
    }
    if (changed) {
      throw new Error(
        'Session changed in another browser tab'
      );
    }
  }

  private synchronizeSession(): boolean {
    const currentRevision = this.readRevision();

    if (currentRevision === this.revision()) {
      return false;
    }

    this.revision.set(currentRevision);

    this.lifecycle.invalidate();
    this.store.clearSession();

    return true;
  }

  private readRevision(): string | null | undefined {
    if (!this.isBrowser) {
      return null;
    }

    try {
      return localStorage.getItem(this.revisionKey);
    } catch {
      // An unreadable revision must never be treated as an empty one.
      return undefined;
    }
  }
}