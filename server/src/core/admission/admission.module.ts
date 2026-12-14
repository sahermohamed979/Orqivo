import { Global, Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { AdmissionInterceptor } from './admission.interceptor.js';
import { AdmissionService } from './admission.service.js';

@Global()
@Module({
  providers: [
    AdmissionService,
    {
      provide: APP_INTERCEPTOR,
      useClass: AdmissionInterceptor,
    },
  ],
  exports: [AdmissionService],
})
export class AdmissionModule {}
