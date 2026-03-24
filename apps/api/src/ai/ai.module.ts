import { Module } from '@nestjs/common';
import { AiAuditService } from './ai-audit.service';
import { AiController } from './ai.controller';
import { AiProviderClient } from './ai-provider.client';
import { AiService } from './ai.service';

@Module({
  controllers: [AiController],
  providers: [AiProviderClient, AiAuditService, AiService],
  exports: [AiService],
})
export class AiModule {}
