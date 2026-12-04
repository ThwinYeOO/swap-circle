import { Injectable } from '@nestjs/common';
import type { HealthStatus } from '@swapcircle/shared';

@Injectable()
export class AppService {
  getHealth(): HealthStatus {
    return { status: 'ok' };
  }
}
