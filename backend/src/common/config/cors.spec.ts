import { getAllowedOrigins } from './cors.js';

describe('CORS/CSRF origins', () => {
  it('uses the existing defaults outside production', () => {
    expect(getAllowedOrigins({ NODE_ENV: 'test' })).toContain(
      'http://localhost:3000',
    );
  });

  it('requires an exact production allowlist', () => {
    const env = { NODE_ENV: 'production' };
    expect(() => getAllowedOrigins(env)).toThrow('CORS_ORIGINS');
    for (const origin of [
      'https://salon.example/path',
      'http://salon.example',
      '*',
    ]) {
      expect(() =>
        getAllowedOrigins({ ...env, CORS_ORIGINS: origin }),
      ).toThrow();
    }
    expect(
      getAllowedOrigins({
        ...env,
        CORS_ORIGINS:
          ' https://salon.example, https://salon.example, https://stage.example ',
      }),
    ).toEqual(['https://salon.example', 'https://stage.example']);
  });
});
