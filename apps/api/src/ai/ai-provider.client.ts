import {
  HttpException,
  HttpStatus,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AnalyzeEditalDto,
  AnalyzeEditalResponseDto,
} from './dto/analyze-edital.dto';

interface FastApiAnalyzeResponse {
  title: string;
  organization: string;
  deadline: string;
  total_budget: string;
  eligible_areas: string[];
  required_documents: string[];
  eligibility_criteria: string[];
  adherence_score: number;
  adherence_reasons: string[];
  summary: string;
  recommended_actions: string[];
}

@Injectable()
export class AiProviderClient {
  private readonly serviceUrl: string;
  private readonly timeoutMs: number;
  private readonly internalToken: string;

  constructor(private readonly configService: ConfigService) {
    this.serviceUrl = this.configService.get<string>('ai.serviceUrl', '');
    this.timeoutMs = this.configService.get<number>('ai.timeoutMs', 60000);
    this.internalToken = this.configService.get<string>('ai.internalToken', '');
  }

  async analyzeEdital(dto: AnalyzeEditalDto, requestId?: string): Promise<{
    result: AnalyzeEditalResponseDto;
    promptTokens: number;
    responseTokens: number;
  }> {
    const response = await this.request<FastApiAnalyzeResponse>(
      '/ai/edital/analyze',
      {
        method: 'POST',
        headers: requestId ? { 'X-Request-Id': requestId } : undefined,
        body: JSON.stringify({
          text: dto.text,
          pdf_url: dto.pdfUrl,
          organization_context: dto.organizationContext,
        }),
      },
    );

    return {
      result: {
        title: response.body.title,
        organization: response.body.organization,
        deadline: response.body.deadline,
        totalBudget: response.body.total_budget,
        eligibleAreas: response.body.eligible_areas,
        requiredDocuments: response.body.required_documents,
        eligibilityCriteria: response.body.eligibility_criteria,
        adherenceScore: response.body.adherence_score,
        adherenceReasons: response.body.adherence_reasons,
        summary: response.body.summary,
        recommendedActions: response.body.recommended_actions,
      },
      promptTokens: response.promptTokens,
      responseTokens: response.responseTokens,
    };
  }

  private async request<T>(
    path: string,
    init: RequestInit,
  ): Promise<{ body: T; promptTokens: number; responseTokens: number }> {
    if (!this.serviceUrl || !this.internalToken) {
      throw new ServiceUnavailableException(
        'AI provider is not configured correctly',
      );
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(`${this.serviceUrl}${path}`, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          'X-Internal-Service-Token': this.internalToken,
          ...(init.headers ?? {}),
        },
        signal: controller.signal,
      });

      const rawBody = await response.text();
      const parsedBody = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : {};

      if (!response.ok) {
        throw new HttpException(
          String(parsedBody.detail ?? 'AI provider request failed'),
          response.status || HttpStatus.BAD_GATEWAY,
        );
      }

      return {
        body: parsedBody as T,
        promptTokens: Number(response.headers.get('X-Prompt-Tokens') ?? 0),
        responseTokens: Number(response.headers.get('X-Response-Tokens') ?? 0),
      };
    } catch (error) {
      if (error instanceof HttpException) {
        throw error;
      }

      throw new ServiceUnavailableException('AI provider is unavailable');
    } finally {
      clearTimeout(timeout);
    }
  }
}
