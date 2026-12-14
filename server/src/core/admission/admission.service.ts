import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import os from 'node:os';
import type { EnvConfig } from '../../config/env.schema.js';
import { PressureMonitor, type PressureSnapshot } from './pressure-monitor.js';
import { BoundedTokenBucketLimiter } from './token-bucket.limiter.js';

export type AdmissionPriority = 'essential' | 'standard' | 'optional';

export interface AdmissionRequest {
  key: string;
  cost?: number;
  priority?: AdmissionPriority;
}

export type AdmissionDecision =
  | {
      allowed: true;
      release: () => void;
      pressureState: PressureSnapshot['state'];
    }
  | {
      allowed: false;
      statusCode: 429 | 503;
      reason:
        | 'rate_limit'
        | 'limiter_saturated'
        | 'in_flight_limit'
        | 'pressure_shedding';
      retryAfterSeconds: number;
      pressureState: PressureSnapshot['state'];
    };

export interface AdmissionMetricsSnapshot {
  inFlight: number;
  maxInFlight: number;
  acceptedTotal: number;
  rejectedRateLimitTotal: number;
  rejectedOverloadTotal: number;
  activeRateLimitKeys: number;
  pressure: PressureSnapshot;
}

@Injectable()
export class AdmissionService {
  private readonly maxInFlight: number;
  private readonly limiter: BoundedTokenBucketLimiter;
  private readonly globalLimiter: BoundedTokenBucketLimiter;
  private readonly pressureMonitor = new PressureMonitor();
  private inFlight = 0;
  private acceptedTotal = 0;
  private rejectedRateLimitTotal = 0;
  private rejectedOverloadTotal = 0;
  private draining = false;

  constructor(configService: ConfigService<EnvConfig, true>) {
    const maxRps = configService.get('MAX_HTTP_RPS', { infer: true });
    const maxKeys = configService.get('RATE_LIMIT_MAX_KEYS', { infer: true });
    this.maxInFlight = configService.get('MAX_IN_FLIGHT_HTTP', { infer: true });

    const rate = {
      capacity: maxRps,
      refillPerSecond: maxRps,
      ttlMs: 60_000,
    };
    this.limiter = new BoundedTokenBucketLimiter({ ...rate, maxKeys });
    this.globalLimiter = new BoundedTokenBucketLimiter({ ...rate, maxKeys: 1 });
  }

  tryAdmit(request: AdmissionRequest): AdmissionDecision {
    const priority = request.priority ?? 'standard';
    const cost = request.cost ?? 1;
    if (!Number.isSafeInteger(cost) || cost < 1) {
      throw new RangeError('Admission cost must be a positive integer');
    }
    const pressure = this.samplePressure();

    if (this.draining) {
      this.rejectedOverloadTotal += 1;
      return {
        allowed: false,
        statusCode: 503,
        reason: 'pressure_shedding',
        retryAfterSeconds: 5,
        pressureState: pressure.state,
      };
    }

    if (this.inFlight >= this.maxInFlight) {
      this.rejectedOverloadTotal += 1;
      return {
        allowed: false,
        statusCode: 503,
        reason: 'in_flight_limit',
        retryAfterSeconds: 1,
        pressureState: pressure.state,
      };
    }

    if (pressure.state === 'CRITICAL' && priority !== 'essential') {
      this.rejectedOverloadTotal += 1;
      return {
        allowed: false,
        statusCode: 503,
        reason: 'pressure_shedding',
        retryAfterSeconds: 5,
        pressureState: pressure.state,
      };
    }

    if (pressure.state === 'OVERLOAD' && priority === 'optional') {
      this.rejectedOverloadTotal += 1;
      return {
        allowed: false,
        statusCode: 503,
        reason: 'pressure_shedding',
        retryAfterSeconds: 3,
        pressureState: pressure.state,
      };
    }

    // A rejected client must not spend shared tokens. Rotating keys cannot
    // increase the API process's aggregate rate or in-flight allowance.
    const client = this.limiter.consume(request.key, cost);
    const tokenResult = client.allowed
      ? this.globalLimiter.consume('http', cost)
      : client;
    if (!tokenResult.allowed) {
      if (tokenResult.saturated) {
        this.rejectedOverloadTotal += 1;
        return {
          allowed: false,
          statusCode: 503,
          reason: 'limiter_saturated',
          retryAfterSeconds: tokenResult.retryAfterSeconds,
          pressureState: pressure.state,
        };
      }
      this.rejectedRateLimitTotal += 1;
      return {
        allowed: false,
        statusCode: 429,
        reason: 'rate_limit',
        retryAfterSeconds: tokenResult.retryAfterSeconds,
        pressureState: pressure.state,
      };
    }

    this.inFlight += 1;
    this.acceptedTotal += 1;
    let released = false;

    return {
      allowed: true,
      pressureState: pressure.state,
      release: () => {
        if (!released) {
          released = true;
          this.inFlight = Math.max(0, this.inFlight - 1);
        }
      },
    };
  }

  startDraining(): void {
    this.draining = true;
  }

  isDraining(): boolean {
    return this.draining;
  }

  getMetrics(): AdmissionMetricsSnapshot {
    const pressure = this.samplePressure();
    return {
      inFlight: this.inFlight,
      maxInFlight: this.maxInFlight,
      acceptedTotal: this.acceptedTotal,
      rejectedRateLimitTotal: this.rejectedRateLimitTotal,
      rejectedOverloadTotal: this.rejectedOverloadTotal,
      activeRateLimitKeys: this.limiter.size(),
      pressure,
    };
  }

  private samplePressure(): PressureSnapshot {
    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const memoryRatio = totalMem > 0 ? (totalMem - freeMem) / totalMem : 0;
    const inFlightRatio =
      this.maxInFlight > 0 ? this.inFlight / this.maxInFlight : 0;

    // On a dev workstation host RAM can be high from other apps; treat RSS
    // relative to a conservative 2 GiB EC2 target cap for local safety testing
    // when NODE_ENV !== 'production'. Actually combine process RSS vs 2 GiB
    // so dev machines don't falsely enter CRITICAL due to unrelated IDE RAM.
    const processRss = process.memoryUsage().rss;
    const targetBudgetBytes = 2 * 1024 * 1024 * 1024;
    const processRatio = processRss / targetBudgetBytes;
    const effectiveMemRatio =
      process.env.NODE_ENV === 'production' ? memoryRatio : processRatio;

    return this.pressureMonitor.evaluate(effectiveMemRatio, inFlightRatio);
  }
}
