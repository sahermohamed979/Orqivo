import { pino, type LoggerOptions } from 'pino';
import { createPinoHttpOptions, resolveRequestId } from './logger.config.js';

describe('safe structured logging', () => {
  it('validates correlation IDs including duplicate and excessive headers', () => {
    expect(resolveRequestId('safe_1-test')).toBe('safe_1-test');
    for (const invalid of [
      ['first', 'second'],
      'a'.repeat(65),
      '  ',
      'bad/value',
      'x\\n',
    ]) {
      expect(resolveRequestId(invalid)).toMatch(/^[a-f0-9-]{36}$/);
    }
  });
  it('serializes only request metadata and redacts sensitive keys and errors', () => {
    let record = '';
    const options = createPinoHttpOptions({
      LOG_LEVEL: 'info',
      SLOW_REQUEST_MS: 1000,
    }).pinoHttp as LoggerOptions;
    const logger = pino(options, {
      write: (chunk: string) => {
        record += chunk;
      },
    });
    const value = 'canary-private@example.test';
    logger.info(
      {
        req: {
          id: 'safe',
          method: 'POST',
          url: '/private/' + value,
          headers: { authorization: value, cookie: value },
          body: { token: value },
        },
        res: { statusCode: 500, headers: { 'set-cookie': value } },
        err: new Error(value),
        token: value,
        prompt: value,
        message: value,
        data: {
          prompt: value,
          secret: value,
          email: value,
          messages: [value],
          args: { password: value },
        },
      },
      'Request complete',
    );
    expect(record).toContain('Request complete');
    expect(record).not.toContain(value);
    expect(record).not.toContain('/private/');
  });
});
