
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AiModule } from '../../src/ai/ai.module.js';
import { RoutingModule } from '../../src/routing/routing.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    AiModule,
    RoutingModule,
  ],
})
export class EvaluationModule {}
