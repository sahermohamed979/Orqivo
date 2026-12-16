import {
  BadRequestException,
  HttpStatus,
  ServiceUnavailableException,
  type ArgumentsHost,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { vi } from 'vitest';
import { AppConfigService } from '../../config/app-config.service.js';
import type { EnvConfig } from '../../config/env.schema.js';
import { GlobalExceptionFilter } from './global-exception.filter.js';

function makeHost(requestId = 'req-test-1') {
  let sentStatus = 0;
  let sentBody: unknown;
  const headers = new Map<string, string>();

  const reply = {
    hasHeader: (name: string) => headers.has(name.toLowerCase()),
    header: (name: string, val: string) => {
      headers.set(name.toLowerCase(), val);
      return reply;
    },
    status: (code: number) => {
      sentStatus = code;
      return reply;
    },
    send: (body: unknown) => {
      sentBody = body;
      return reply;
    },
  };

  const request = {
    id: requestId,
    headers: {},
  };

  const host = {
    getType: () => 'http',
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => reply,
    }),
  } as unknown as ArgumentsHost;

  return {
    host,
    getResult: () => ({ sentStatus, sentBody, headers }),
  };
}

function makeFilter(nodeEnv: EnvConfig['NODE_ENV']) {
  const config = {
    get: (key: keyof EnvConfig) => (key === 'NODE_ENV' ? nodeEnv : undefined),
  } as ConfigService<EnvConfig, true>;
  return new GlobalExceptionFilter(new AppConfigService(config));
}

describe('GlobalExceptionFilter', () => {
  it('formats standard HTTP exceptions into ApiErrorEnvelope with requestId', () => {
    const filter = makeFilter('development');
    const { host, getResult } = makeHost('corr-1');

    filter.catch(
      new BadRequestException({
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        issues: [{ path: 'name', message: 'Required' }],
      }),
      host,
    );

    const { sentStatus, sentBody, headers } = getResult();
    expect(sentStatus).toBe(HttpStatus.BAD_REQUEST);
    expect(headers.get('x-request-id')).toBe('corr-1');
    expect(headers.get('cache-control')).toBe('private, no-store');
    expect(sentBody).toMatchObject({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        statusCode: 400,
        requestId: 'corr-1',
        details: { issues: [{ path: 'name', message: 'Required' }] },
      },
    });
  });

  it('preserves protocol-specific readiness payloads', () => {
    const filter = makeFilter('production');
    const { host, getResult } = makeHost('corr-2');

    filter.catch(
      new ServiceUnavailableException({
        status: 'draining',
        service: 'server',
      }),
      host,
    );

    const { sentStatus, sentBody } = getResult();
    expect(sentStatus).toBe(503);
    expect(sentBody).toMatchObject({ status: 'draining', service: 'server' });
  });

  it('maps Fastify FST_ERR_CTP_BODY_TOO_LARGE to 413 PAYLOAD_TOO_LARGE', () => {
    const filter = makeFilter('production');
    const { host, getResult } = makeHost('corr-3');

    filter.catch({ code: 'FST_ERR_CTP_BODY_TOO_LARGE', statusCode: 413 }, host);

    const { sentStatus, sentBody } = getResult();
    expect(sentStatus).toBe(413);
    expect(sentBody).toMatchObject({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        statusCode: 413,
        requestId: 'corr-3',
      },
    });
  });

  it('does not echo framework, HTTP or readiness internals', () => {
    const filter = makeFilter('production');
    for (const error of [
      { statusCode: 400, message: 'private.example' },
      new BadRequestException({
        message: 'private.example',
        code: 'private.example',
      }),
      new ServiceUnavailableException({
        status: 'unhealthy',
        database: 'private.example',
      }),
    ]) {
      const { host, getResult } = makeHost('invalid id');
      filter.catch(error, host);
      expect(JSON.stringify(getResult().sentBody)).not.toMatch(
        /private.example|invalid id/,
      );
    }
  });

  it('redacts internal error messages in production', () => {
    const filter = makeFilter('production');
    const { host, getResult } = makeHost('corr-4');
    const loggerSpy = vi
      .spyOn(
        (filter as unknown as { logger: { error: () => void } }).logger,
        'error',
      )
      .mockImplementation(() => undefined);

    filter.catch(new Error('secret connection string leaked'), host);
    expect(JSON.stringify(loggerSpy.mock.calls)).not.toContain(
      'secret connection',
    );
    loggerSpy.mockRestore();

    const { sentStatus, sentBody } = getResult();
    expect(sentStatus).toBe(500);
    expect(sentBody).toMatchObject({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Internal server error',
        statusCode: 500,
        requestId: 'corr-4',
      },
    });
  });
});
