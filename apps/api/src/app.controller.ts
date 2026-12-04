import { Controller, Get } from '@nestjs/common';
import type { ApiSuccess, HealthStatus } from '@swapcircle/shared';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get('health')
  getHealth(): ApiSuccess<HealthStatus> {
    return { data: this.appService.getHealth() };
  }
}
