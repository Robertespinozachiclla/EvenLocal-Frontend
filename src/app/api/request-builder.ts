export class RequestBuilder {
  private readonly queryParams = new Map<string, string>();
  private bodyValue: unknown = null;

  constructor(
    private readonly rootUrl: string,
    private path: string,
    private readonly method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  ) {}

  pathParam(name: string, value: string | number): this {
    this.path = this.path.replace(`{${name}}`, encodeURIComponent(String(value)));
    return this;
  }

  queryParam(name: string, value: unknown): this {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      this.queryParams.set(name, String(value));
    }
    return this;
  }

  body(value: unknown): this {
    this.bodyValue = value;
    return this;
  }

  build(): {
    method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
    url: string;
    body: unknown;
  } {
    const base = this.rootUrl.replace(/\/+$/, '');
    const cleanPath = this.path.startsWith('/') ? this.path : `/${this.path}`;
    const queryString = Array.from(this.queryParams.entries())
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
      .join('&');

    const url = queryString ? `${base}${cleanPath}?${queryString}` : `${base}${cleanPath}`;
    return {
      method: this.method,
      url,
      body: this.bodyValue
    };
  }
}