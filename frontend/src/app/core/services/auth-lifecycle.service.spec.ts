
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import {
  EMPTY,
  Subject,
  of,
  throwError,
} from 'rxjs';

import { AuthLifecycleService } from './auth-lifecycle.service';

describe('AuthLifecycleService', () => {
  let service: AuthLifecycleService;

  beforeEach(() => {
    TestBed.configureTestingModule({});

    service = TestBed.inject(AuthLifecycleService);
  });

  describe('Initialization', () => {
    it('should initialize in an idle state', () => {
      expect(service).toBeTruthy();
      expect(service.busy()).toBe(false);
      expect(service.generation()).toBe(0);
    });

    it('should recognize the current generation', () => {
      expect(service.isCurrent(0)).toBe(true);
      expect(service.isCurrent(1)).toBe(false);
      expect(service.isCurrent(-1)).toBe(false);
    });
  });

  describe('Session generation management', () => {
    it('should invalidate the previous generation', () => {
      const previousGeneration = service.generation();

      service.invalidate();

      expect(service.generation()).toBe(
        previousGeneration + 1,
      );

      expect(
        service.isCurrent(previousGeneration),
      ).toBe(false);

      expect(
        service.isCurrent(service.generation()),
      ).toBe(true);
    });

    it('should increment the generation on every invalidation', () => {
      service.invalidate();
      service.invalidate();
      service.invalidate();

      expect(service.generation()).toBe(3);

      expect(service.isCurrent(0)).toBe(false);
      expect(service.isCurrent(1)).toBe(false);
      expect(service.isCurrent(2)).toBe(false);
      expect(service.isCurrent(3)).toBe(true);
    });
  });

  describe('Exclusive operation execution', () => {
    it('should defer execution until subscription', () => {
      const operation = vi.fn(() => of('success'));

      const result$ = service.runExclusive(operation);

      expect(operation).not.toHaveBeenCalled();
      expect(service.busy()).toBe(false);

      result$.subscribe();

      expect(operation).toHaveBeenCalledTimes(1);
    });

    it('should remain busy while an operation is active', () => {
      const operation$ = new Subject<string>();

      service.runExclusive(
        () => operation$,
      ).subscribe();

      expect(service.busy()).toBe(true);

      operation$.next('result');

      expect(service.busy()).toBe(true);

      operation$.complete();

      expect(service.busy()).toBe(false);
    });

    it('should return the successful operation result', () => {
      const next = vi.fn();
      const complete = vi.fn();

      service.runExclusive(
        () => of('operation-result'),
      ).subscribe({
        next,
        complete,
      });

      expect(next).toHaveBeenCalledExactlyOnceWith(
        'operation-result',
      );

      expect(complete).toHaveBeenCalledTimes(1);
    });

    it('should release the busy state after completion', () => {
      const operation$ = new Subject<void>();

      service.runExclusive(
        () => operation$,
      ).subscribe();

      expect(service.busy()).toBe(true);

      operation$.complete();

      expect(service.busy()).toBe(false);
    });

    it('should reject a competing authentication operation', () => {
      const firstOperation$ = new Subject<string>();

      const secondOperation = vi.fn(
        () => of('second-result'),
      );

      service.runExclusive(
        () => firstOperation$,
      ).subscribe();

      const next = vi.fn();
      const error = vi.fn();

      service.runExclusive(
        secondOperation,
      ).subscribe({
        next,
        error,
      });

      expect(next).not.toHaveBeenCalled();

      expect(error).toHaveBeenCalledExactlyOnceWith(
        new Error(
          'Authentication operation already in progress',
        ),
      );

      expect(secondOperation).not.toHaveBeenCalled();

      // Rejecting another operation must not release
      // the active operation's exclusive state.
      expect(service.busy()).toBe(true);

      firstOperation$.complete();

      expect(service.busy()).toBe(false);
    });

    it('should allow another operation after completion', () => {
      const firstOperation$ = new Subject<string>();
      const secondOperation = vi.fn(
        () => of('second-result'),
      );

      service.runExclusive(
        () => firstOperation$,
      ).subscribe();

      firstOperation$.next('first-result');
      firstOperation$.complete();

      const next = vi.fn();

      service.runExclusive(
        secondOperation,
      ).subscribe(next);

      expect(secondOperation).toHaveBeenCalledTimes(1);

      expect(next).toHaveBeenCalledExactlyOnceWith(
        'second-result',
      );

      expect(service.busy()).toBe(false);
    });
  });

  describe('Error handling and recovery', () => {
    it('should release exclusive state after an observable failure', () => {
      const operation$ = new Subject<string>();
      const failure = new Error('Operation failed');
      const error = vi.fn();

      service.runExclusive(
        () => operation$,
      ).subscribe({
        error,
      });

      expect(service.busy()).toBe(true);

      operation$.error(failure);

      expect(error).toHaveBeenCalledExactlyOnceWith(
        failure,
      );

      expect(service.busy()).toBe(false);
    });

    it('should handle synchronous operation exceptions', () => {
      const failure = new Error(
        'Synchronous operation error',
      );

      const operation = vi.fn(() => {
        throw failure;
      });

      const error = vi.fn();

      service.runExclusive(operation).subscribe({
        error,
      });

      expect(operation).toHaveBeenCalledTimes(1);

      expect(error).toHaveBeenCalledExactlyOnceWith(
        failure,
      );

      expect(service.busy()).toBe(false);
    });

    it('should allow another operation after failure', () => {
      const failure = new Error('Operation failed');

      service.runExclusive(
        () => throwError(() => failure),
      ).subscribe({
        error: vi.fn(),
      });

      expect(service.busy()).toBe(false);

      const next = vi.fn();

      service.runExclusive(
        () => of('recovered'),
      ).subscribe(next);

      expect(next).toHaveBeenCalledExactlyOnceWith(
        'recovered',
      );

      expect(service.busy()).toBe(false);
    });
  });

  describe('Shared operation execution', () => {
    it('should execute a shared operation only once', () => {
      const operation$ = new Subject<string>();

      const operation = vi.fn(
        () => operation$,
      );

      const shared$ = service.runExclusive(operation);

      const first = vi.fn();
      const second = vi.fn();

      shared$.subscribe(first);
      shared$.subscribe(second);

      expect(operation).toHaveBeenCalledTimes(1);
      expect(service.busy()).toBe(true);

      operation$.next('shared-result');
      operation$.complete();

      expect(first).toHaveBeenCalledExactlyOnceWith(
        'shared-result',
      );

      expect(second).toHaveBeenCalledExactlyOnceWith(
        'shared-result',
      );

      expect(service.busy()).toBe(false);
    });

    it('should replay the completed operation result', () => {
      const operation = vi.fn(
        () => of('completed-result'),
      );

      const shared$ = service.runExclusive(operation);

      const first = vi.fn();
      const second = vi.fn();

      shared$.subscribe(first);
      shared$.subscribe(second);

      expect(operation).toHaveBeenCalledTimes(1);

      expect(first).toHaveBeenCalledExactlyOnceWith(
        'completed-result',
      );

      expect(second).toHaveBeenCalledExactlyOnceWith(
        'completed-result',
      );

      expect(service.busy()).toBe(false);
    });

    it('should propagate the same error to concurrent subscribers', () => {
      const operation$ = new Subject<string>();
      const operation = vi.fn(() => operation$);

      const shared$ = service.runExclusive(operation);

      const firstError = vi.fn();
      const secondError = vi.fn();

      shared$.subscribe({
        error: firstError,
      });

      shared$.subscribe({
        error: secondError,
      });

      const failure = new Error('Shared operation failed');

      operation$.error(failure);

      expect(operation).toHaveBeenCalledTimes(1);

      expect(firstError).toHaveBeenCalledExactlyOnceWith(
        failure,
      );

      expect(secondError).toHaveBeenCalledExactlyOnceWith(
        failure,
      );

      expect(service.busy()).toBe(false);
    });

    it('should replay a completed error without reexecuting the operation', () => {
      const failure = new Error('Operation failed');

      const operation = vi.fn(
        () => throwError(() => failure),
      );

      const shared$ = service.runExclusive(operation);

      const firstError = vi.fn();
      const secondError = vi.fn();

      shared$.subscribe({
        error: firstError,
      });

      shared$.subscribe({
        error: secondError,
      });

      expect(operation).toHaveBeenCalledTimes(1);

      expect(firstError).toHaveBeenCalledExactlyOnceWith(
        failure,
      );

      expect(secondError).toHaveBeenCalledExactlyOnceWith(
        failure,
      );

      expect(service.busy()).toBe(false);
    });
  });

  describe('Cancellation protection', () => {
    it('should maintain exclusivity after the original subscriber unsubscribes', () => {
      const operation$ = new Subject<string>();
      const operation = vi.fn(() => operation$);

      const shared$ = service.runExclusive(operation);

      const first = vi.fn();
      const second = vi.fn();

      const subscription = shared$.subscribe(first);

      subscription.unsubscribe();

      expect(service.busy()).toBe(true);
      expect(operation$.observed).toBe(true);

      const competingOperation = vi.fn(
        () => of('competing-result'),
      );

      const error = vi.fn();

      service.runExclusive(
        competingOperation,
      ).subscribe({
        error,
      });

      expect(error).toHaveBeenCalledTimes(1);
      expect(competingOperation).not.toHaveBeenCalled();

      shared$.subscribe(second);

      operation$.next('final-result');
      operation$.complete();

      expect(first).not.toHaveBeenCalled();

      expect(second).toHaveBeenCalledExactlyOnceWith(
        'final-result',
      );

      expect(operation).toHaveBeenCalledTimes(1);
      expect(service.busy()).toBe(false);
    });
  });

  describe('Generation and operation consistency', () => {
    it('should preserve operation exclusivity during generation invalidation', () => {
      const operation$ = new Subject<void>();

      const generation = service.generation();

      service.runExclusive(
        () => operation$,
      ).subscribe();

      service.invalidate();

      expect(service.isCurrent(generation)).toBe(false);
      expect(service.busy()).toBe(true);

      operation$.complete();

      expect(service.busy()).toBe(false);
    });

    it('should not change generation automatically after successful execution', () => {
      const generation = service.generation();

      service.runExclusive(
        () => of('success'),
      ).subscribe();

      expect(service.generation()).toBe(generation);
      expect(service.isCurrent(generation)).toBe(true);
    });

    it('should not change generation automatically after failed execution', () => {
      const generation = service.generation();

      service.runExclusive(
        () => throwError(
          () => new Error('Operation failed'),
        ),
      ).subscribe({
        error: vi.fn(),
      });

      expect(service.generation()).toBe(generation);
      expect(service.isCurrent(generation)).toBe(true);
      expect(service.busy()).toBe(false);
    });

    it('should release exclusivity when an operation completes without a value', () => {
      const next = vi.fn();
      const complete = vi.fn();

      service.runExclusive(
        () => EMPTY,
      ).subscribe({
        next,
        complete,
      });

      expect(next).not.toHaveBeenCalled();
      expect(complete).toHaveBeenCalledTimes(1);
      expect(service.busy()).toBe(false);
    });
  });
});
