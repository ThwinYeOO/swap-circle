import type { ApiError, ApiSuccess } from '@swapcircle/shared';

const apiBaseUrl = (import.meta.env.VITE_API_URL ?? '/api/v1')
  .replace(/\/+$/, '');

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiRequestError';
  }
}

type ApiRequestOptions = Omit<RequestInit, 'headers'> & {
  accessToken?: string;
  headers?: HeadersInit;
};

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { accessToken, headers: requestHeaders, ...requestOptions } = options;
  const headers = new Headers(requestHeaders);
  if (requestOptions.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (accessToken) {
    headers.set('Authorization', `Bearer ${accessToken}`);
  }

  let response: Response;
  try {
    response = await fetch(`${apiBaseUrl}/${path.replace(/^\/+/, '')}`, {
      ...requestOptions,
      credentials: 'include',
      headers,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new ApiRequestError(
        'We could not connect to SwapCircle. Check your connection and try again.',
        0,
        'NETWORK_ERROR',
      );
    }
    throw error;
  }

  const payload = (await response.json()) as ApiSuccess<T> | ApiError;

  if (!response.ok) {
    const error = 'error' in payload ? payload.error : undefined;
    throw new ApiRequestError(
      error?.message ?? 'The request could not be completed.',
      response.status,
      error?.code,
    );
  }

  if (!('data' in payload)) {
    throw new Error('The API returned an invalid response.');
  }

  return payload.data;
}
