import { Controller, Get } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import { AppService } from './app.service.js';

@ApiTags('Root')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Root service banner' })
  @ApiProduces('text/plain')
  @ApiOkResponse({ schema: { type: 'string', example: 'Synvora API' } })
  getHello(): string {
    return this.appService.getHello();
  }
}
