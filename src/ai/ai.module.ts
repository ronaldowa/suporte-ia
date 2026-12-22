
import { Module } from '@nestjs/common';

import { AiService } from './ai.service.js';
import { InvestigationService } from './investigation.service.js';
import { aiModelProvider } from './ai.provider.js';

@Module({
  providers: [
    aiModelProvider,
    AiService,
    InvestigationService,
  ],
  exports: [
    AiService,
    InvestigationService,
  ],
})
export class AiModule {}
