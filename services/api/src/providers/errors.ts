export class ProviderError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly retryable = status === 429 || status === 503 || status >= 500,
  ) {
    super(message);
    this.name = 'ProviderError';
  }
}

export const providerNotConfigured = (provider: string, envName: string) =>
  new ProviderError(
    503,
    'provider-not-configured',
    `${provider} is not configured. Set ${envName} on the backend.`,
    false,
  );

export const providerBusy = (provider: string, detail?: string) =>
  new ProviderError(
    503,
    'provider-busy',
    detail ? `${provider} is busy: ${detail}` : `${provider} is temporarily busy.`,
    true,
  );
