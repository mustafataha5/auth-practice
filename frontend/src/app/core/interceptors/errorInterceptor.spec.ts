import {
    HttpErrorResponse,
    HttpEvent,
    HttpHandlerFn,
    HttpRequest,
    HttpResponse,
} from '@angular/common/http';

import { firstValueFrom, of, throwError } from 'rxjs';
import { vi } from 'vitest';

import { environment } from '../../../environments/environment';
import { errorInterceptor } from './errorInterceptor';

describe('errorInterceptor', () => {
    let originalProduction: boolean;

    beforeEach(() => {
        originalProduction = environment.production;

        vi.spyOn(console, 'warn').mockImplementation(() => { });
    });

    afterEach(() => {
        environment.production = originalProduction;
        vi.restoreAllMocks();
    });

    function createRequest(): HttpRequest<unknown> {
        return new HttpRequest(
            'GET',
            '/api/v1/auth/me',
        );
    }

    function createError(status: number): HttpErrorResponse {
        return new HttpErrorResponse({
            status,
            statusText: 'Request failed',
            url: '/api/v1/auth/me',
            error: {
                detail: 'Request failed',
            },
        });
    }

    function executeWithError(
        error: unknown,
        request = createRequest(),
    ): Promise<HttpEvent<unknown>> {
        const next: HttpHandlerFn = vi.fn(() =>
            throwError(() => error),
        );

        return firstValueFrom(
            errorInterceptor(request, next),
        );
    }

    describe('Successful requests', () => {
        it('forwards the original request unchanged', async () => {
            const request = createRequest();

            const response = new HttpResponse({
                status: 200,
                body: { success: true },
            });

            const next = vi.fn(
                (_request: HttpRequest<unknown>) => of(response),
            );

            await firstValueFrom(
                errorInterceptor(request, next),
            );

            expect(next).toHaveBeenCalledTimes(1);
            expect(next).toHaveBeenCalledWith(request);
            expect(next.mock.calls[0][0]).toBe(request);
        });

        it('returns the original successful response', async () => {
            const response = new HttpResponse({
                status: 200,
                body: { success: true },
            });

            const next: HttpHandlerFn = () => of(response);

            const result = await firstValueFrom(
                errorInterceptor(createRequest(), next),
            );

            expect(result).toBe(response);
        });

        it('does not log successful requests', async () => {
            environment.production = false;

            const next: HttpHandlerFn = () =>
                of(new HttpResponse({ status: 200 }));

            await firstValueFrom(
                errorInterceptor(createRequest(), next),
            );

            expect(console.warn).not.toHaveBeenCalled();
        });
    });

    describe('Development error handling', () => {
        beforeEach(() => {
            environment.production = false;
        });

        it.each([
            0,
            400,
            401,
            403,
            404,
            409,
            422,
            429,
            500,
            503,
        ])('logs and propagates HTTP error %s', async status => {
            const error = createError(status);

            await expect(
                executeWithError(error),
            ).rejects.toBe(error);

            expect(console.warn).toHaveBeenCalledTimes(1);

            expect(console.warn).toHaveBeenCalledWith(
                '[HTTP Error]',
                {
                    method: 'GET',
                    status,
                },
            );
        });

        it('logs the correct HTTP request method', async () => {
            const request = new HttpRequest(
                'POST',
                '/api/v1/auth/login',
                {},
            );

            const error = createError(401);

            await expect(
                executeWithError(error, request),
            ).rejects.toBe(error);

            expect(console.warn).toHaveBeenCalledWith(
                '[HTTP Error]',
                {
                    method: 'POST',
                    status: 401,
                },
            );
        });

        it('does not include sensitive request or error details in logs', async () => {
            const request = new HttpRequest(
                'POST',
                '/api/v1/auth/login?secret=test-query-secret',
                {
                    email: 'user@example.com',
                    password: 'test-password',
                },
            ).clone({
                setHeaders: {
                    Authorization: 'Bearer test-access-token',
                    'X-CSRF-Intent': '1',
                },
                withCredentials: true,
            });

            const error = new HttpErrorResponse({
                status: 401,
                url: request.url,
                error: {
                    detail: 'sensitive-error-detail',
                },
            });

            await expect(
                executeWithError(error, request),
            ).rejects.toBe(error);

            expect(console.warn).toHaveBeenCalledTimes(1);

            expect(console.warn).toHaveBeenCalledWith(
                '[HTTP Error]',
                {
                    method: 'POST',
                    status: 401,
                },
            );
        });
    });

    describe('Production error handling', () => {
        beforeEach(() => {
            environment.production = true;
        });

        it.each([
            0,
            400,
            401,
            403,
            404,
            429,
            500,
            503,
        ])('propagates HTTP error %s without logging', async status => {
            const error = createError(status);

            await expect(
                executeWithError(error),
            ).rejects.toBe(error);

            expect(console.warn).not.toHaveBeenCalled();
        });
    });

    describe('Non-HTTP errors', () => {
        it.each([
            true,
            false,
        ])(
            'propagates unexpected errors without logging when production=%s',
            async production => {
                environment.production = production;

                const error = new Error('Unexpected error');

                await expect(
                    executeWithError(error),
                ).rejects.toBe(error);

                expect(console.warn).not.toHaveBeenCalled();
            },
        );
    });

    describe('Request execution', () => {
        it('does not retry failed requests', async () => {
            const request = createRequest();
            const error = createError(500);

            const next = vi.fn(
                (_request: HttpRequest<unknown>) =>
                    throwError(() => error),
            );

            await expect(
                firstValueFrom(
                    errorInterceptor(request, next),
                ),
            ).rejects.toBe(error);

            expect(next).toHaveBeenCalledTimes(1);
        });
    });
});