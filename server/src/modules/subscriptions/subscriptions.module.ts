import { Module } from '@nestjs/common';
import { QuotaService } from './application/quota.service.js';
import { SUBSCRIPTION_REPOSITORY } from './application/subscription.ports.js';
import { InMemorySubscriptionRepository } from './infrastructure/in-memory-subscription.repository.js';
import { SubscriptionsController } from './presentation/subscriptions.controller.js';

@Module({
  controllers: [SubscriptionsController],
  providers: [
    QuotaService,
    {
      provide: SUBSCRIPTION_REPOSITORY,
      useClass: InMemorySubscriptionRepository,
    },
  ],
  exports: [QuotaService, SUBSCRIPTION_REPOSITORY],
})
export class SubscriptionsModule {}
