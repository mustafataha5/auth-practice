import { Injectable, signal } from '@angular/core';

import {
  Observable,
  ReplaySubject,
  defer,
  finalize,
  share,
  throwError,
} from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AuthLifecycleService {
  private readonly _generation = signal(0);
  private readonly _busy = signal(false);

  readonly generation = this._generation.asReadonly();
  readonly busy = this._busy.asReadonly();

  isCurrent(generation: number): boolean {
    return this._generation() === generation;
  }

  invalidate(): void {
    this._generation.update(value => value + 1);
  }

  runExclusive<T>(
    operation: () => Observable<T>,
  ): Observable<T> {
    return defer(() => {
      if (this._busy()) {
        return throwError(
          () => new Error('Authentication operation already in progress'),
        );
      }

      this._busy.set(true);

      return defer(operation).pipe(
        finalize(() => this._busy.set(false)),
      );
    }).pipe(
      share({
        connector: () => new ReplaySubject<T>(1),
        resetOnError: false,
        resetOnComplete: false,
        resetOnRefCountZero: false,
      }),
    );
  }
}