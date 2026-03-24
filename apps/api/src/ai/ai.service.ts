import {
  BadRequestException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { User } from '../entities/user.entity';
import { AiAuditService } from './ai-audit.service';
import { AiProviderClient } from './ai-provider.client';
import {
  AiLogSummaryDto,
  AnalyzeEditalDto,
  AnalyzeEditalResponseDto,
} from './dto/analyze-edital.dto';

const ANALYZE_ENDPOINT = '/ai/edital/analyze';

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly aiProviderClient: AiProviderClient,
    private readonly aiAuditService: AiAuditService,
  ) {}

  async analyzeEdital(
    dto: AnalyzeEditalDto,
    user: User,
    requestId?: string,
  ): Promise<AnalyzeEditalResponseDto> {
    if (!dto.text?.trim() && !dto.pdfUrl?.trim()) {
      throw new BadRequestException(
        'Provide edital text or a public PDF URL for analysis',
      );
    }

    const startedAt = Date.now();

    try {
      const { result, promptTokens, responseTokens } =
        await this.aiProviderClient.analyzeEdital(dto, requestId);

      const latencyMs = Date.now() - startedAt;
      await this.aiAuditService.logSuccess({
        userId: user.id,
        requestId,
        endpoint: ANALYZE_ENDPOINT,
        payload: dto,
        response: result,
        latencyMs,
        promptTokens,
        responseTokens,
      });

      this.logger.log(
        JSON.stringify({
          type: 'ai_call',
          endpoint: ANALYZE_ENDPOINT,
          requestId,
          userId: user.id,
          latencyMs,
          promptTokens,
          responseTokens,
          status: 'ok',
        }),
      );

      return result;
    } catch (error) {
      const latencyMs = Date.now() - startedAt;
      const message =
        error instanceof Error ? error.message : 'Unknown AI error';

      await this.aiAuditService.logFailure({
        userId: user.id,
        requestId,
        endpoint: ANALYZE_ENDPOINT,
        payload: dto,
        latencyMs,
        error: message,
      });

      this.logger.error(
        JSON.stringify({
          type: 'ai_call',
          endpoint: ANALYZE_ENDPOINT,
          requestId,
          userId: user.id,
          latencyMs,
          status: 'error',
          error: message,
        }),
      );

      throw error;
    }
  }

  async getUserSummary(user: User): Promise<AiLogSummaryDto> {
    return this.aiAuditService.getTodaySummary(user.id);
  }
}
