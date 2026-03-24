import {
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
} from 'class-validator';

export class AnalyzeEditalDto {
  @IsOptional()
  @IsString()
  @MaxLength(100000)
  text?: string;

  @IsOptional()
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
  })
  pdfUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  organizationContext?: string;
}

export interface AnalyzeEditalResponseDto {
  title: string;
  organization: string;
  deadline: string;
  totalBudget: string;
  eligibleAreas: string[];
  requiredDocuments: string[];
  eligibilityCriteria: string[];
  adherenceScore: number;
  adherenceReasons: string[];
  summary: string;
  recommendedActions: string[];
}

export interface AiLogSummaryDto {
  date: string;
  totalCalls: number;
  successfulCalls: number;
  failedCalls: number;
  totalPromptTokens: number;
  totalResponseTokens: number;
  avgLatencyMs: number;
  p95LatencyMs: number;
}
