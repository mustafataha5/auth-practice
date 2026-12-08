import { computed } from '@angular/core';
import { toObservable } from '@angular/core/rxjs-interop';

import { Observable, filter, take } from 'rxjs';

import { AuthFacade } from '../facades/auth.facade';

export function waitForAuthReady(
  auth: AuthFacade,
): Observable<boolean> {
  const isReady = computed(
    () =>
      auth.isInitialized() &&
      !auth.isLoading() &&
      !auth.isBusy(),
  );

  return toObservable(isReady).pipe(
    filter(ready => ready),
    take(1),
  );
}