
import { Module } from '@nestjs/common';
import { AiService } from './ai.service.js';
import { aiModelProvider } from './ai.provider.js';

@Module({
  providers: [aiModelProvider, AiService],
  exports: [AiService],
})
export class AiModule {}
