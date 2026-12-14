export type PressureState = 'NORMAL' | 'ELEVATED' | 'OVERLOAD' | 'CRITICAL';

export interface PressureSnapshot {
  state: PressureState;
  memoryRatio: number;
  inFlightRatio: number;
  updatedAt: string;
}

export interface PressureMonitorConfig {
  elevatedMemoryRatio?: number;
  overloadMemoryRatio?: number;
  criticalMemoryRatio?: number;
  hysteresisMargin?: number;
}

export class PressureMonitor {
  private currentState: PressureState = 'NORMAL';
  private lastUpdatedAt = new Date().toISOString();
  private readonly elevatedMemoryRatio: number;
  private readonly overloadMemoryRatio: number;
  private readonly criticalMemoryRatio: number;
  private readonly hysteresisMargin: number;

  constructor(config: PressureMonitorConfig = {}) {
    this.elevatedMemoryRatio = config.elevatedMemoryRatio ?? 0.7;
    this.overloadMemoryRatio = config.overloadMemoryRatio ?? 0.8;
    this.criticalMemoryRatio = config.criticalMemoryRatio ?? 0.9;
    this.hysteresisMargin = config.hysteresisMargin ?? 0.05;
  }

  evaluate(memoryRatio: number, inFlightRatio: number): PressureSnapshot {
    const load = Math.max(
      clampRatio(memoryRatio),
      clampRatio(inFlightRatio),
    );
    const nextState = this.computeNextState(load);

    this.currentState = nextState;
    this.lastUpdatedAt = new Date().toISOString();

    return {
      state: this.currentState,
      memoryRatio: clampRatio(memoryRatio),
      inFlightRatio: clampRatio(inFlightRatio),
      updatedAt: this.lastUpdatedAt,
    };
  }

  getState(): PressureState {
    return this.currentState;
  }

  private computeNextState(load: number): PressureState {
    if (load >= this.criticalMemoryRatio) {
      return 'CRITICAL';
    }
    if (load >= this.overloadMemoryRatio) {
      return this.currentState === 'CRITICAL' &&
        load >= this.criticalMemoryRatio - this.hysteresisMargin
        ? 'CRITICAL'
        : 'OVERLOAD';
    }
    if (load >= this.elevatedMemoryRatio) {
      if (
        this.currentState === 'CRITICAL' &&
        load >= this.criticalMemoryRatio - this.hysteresisMargin
      ) {
        return 'CRITICAL';
      }
      if (
        this.currentState === 'OVERLOAD' &&
        load >= this.overloadMemoryRatio - this.hysteresisMargin
      ) {
        return 'OVERLOAD';
      }
      return 'ELEVATED';
    }

    if (
      this.currentState === 'ELEVATED' &&
      load >= this.elevatedMemoryRatio - this.hysteresisMargin
    ) {
      return 'ELEVATED';
    }

    return 'NORMAL';
  }
}

function clampRatio(value: number): number {
  if (!Number.isFinite(value) || value < 0) {
    return 0;
  }
  return Math.min(1, value);
}
