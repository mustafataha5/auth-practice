
/**
 * Returns a normalized API-relative path for requests
 * targeting the configured backend.
 *
 * Returns null when the destination is outside the
 * configured API origin or pathname.
 */
export function getApiRelativePath(
  requestUrl: string,
  apiUrl: string,
  baseUrl: string,
): string | null {
  try {
    const api = new URL(apiUrl, baseUrl);
    const request = new URL(requestUrl, baseUrl);

    // Restrict authentication to HTTP(S) destinations.
    if (
      !['http:', 'https:'].includes(api.protocol) ||
      !['http:', 'https:'].includes(request.protocol)
    ) {
      return null;
    }

    // Reject embedded URL credentials.
    if (
      api.username ||
      api.password ||
      request.username ||
      request.password
    ) {
      return null;
    }

    // Validate the complete origin, including port.
    if (request.origin !== api.origin) {
      return null;
    }

    const apiPath = api.pathname.replace(/\/+$/, '');
    const requestPath = request.pathname.replace(/\/+$/, '');

    // V1 endpoints use canonical, unencoded paths.
    // Reject ambiguous paths rather than relying on
    // proxy or backend decoding behavior.
    if (
      !apiPath ||
      apiPath.includes('%') ||
      requestPath.includes('%') ||
      apiPath.includes('//') ||
      requestPath.includes('//')
    ) {
      return null;
    }

    // Enforce the API pathname boundary.
    if (!requestPath.startsWith(`${apiPath}/`)) {
      return null;
    }

    return requestPath.slice(apiPath.length);
  } catch {
    // Invalid URLs must never receive application tokens.
    return null;
  }
}
