import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
} from '@angular/core';

import { DOCUMENT } from '@angular/common';

import {
  ActivatedRoute,
  RouterLink,
} from '@angular/router';

import { toSignal } from '@angular/core/rxjs-interop';

import {
  ERROR_PAGES,
  ErrorCode,
  isErrorCode,
} from './error-page.config';

@Component({
  selector: 'app-error-page',
  imports: [RouterLink],
  templateUrl: './error-page.html',
  styleUrl: './error-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ErrorPage {
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);

  private readonly routeData = toSignal(
    this.route.data,
    {
      initialValue: this.route.snapshot.data,
    },
  );

  readonly errorCode = computed<ErrorCode>(() => {
    const code = this.routeData()['code'];

    return isErrorCode(code) ? code : 404;
  });

  readonly config = computed(
    () => ERROR_PAGES[this.errorCode()],
  );

  reloadPage(): void {
    this.document.defaultView?.location.reload();
  }
}