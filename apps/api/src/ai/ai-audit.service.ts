import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { appendFile, mkdir, readFile } from 'fs/promises';
import { dirname, join } from 'path';
import {
  AiLogSummaryDto,
  AnalyzeEditalDto,
  AnalyzeEditalResponseDto,
} from './dto/analyze-edital.dto';

interface AiAuditEntry {
  timestamp: string;
  requestId: string | null;
  userId: string;
  endpoint: string;
  prompt: string | null;
  response: string | null;
  latencyMs: number;
  promptTokens: number;
  responseTokens: number;
  status: 'ok' | 'error';
  error?: string;
}

@Injectable()
export class AiAuditService {
  private readonly logFilePath: string;

  constructor(private readonly configService: ConfigService) {
    const logDir = this.configService.get<string>('app.logDir', 'logs');
    this.logFilePath = join(process.cwd(), logDir, 'ai_calls.jsonl');
  }

  async logSuccess(params: {
    requestId?: string | null;
    userId: string;
    endpoint: string;
    payload: AnalyzeEditalDto;
    response: AnalyzeEditalResponseDto;
    latencyMs: number;
    promptTokens: number;
    responseTokens: number;
  }): Promise<void> {
    await this.writeEntry({
      timestamp: new Date().toISOString(),
      requestId: params.requestId ?? null,
      userId: params.userId,
      endpoint: params.endpoint,
      prompt: this.truncateForLog(params.payload.text ?? params.payload.pdfUrl ?? null),
      response: this.truncateForLog(JSON.stringify(params.response)),
      latencyMs: params.latencyMs,
      promptTokens: params.promptTokens,
      responseTokens: params.responseTokens,
      status: 'ok',
    });
  }

  async logFailure(params: {
    requestId?: string | null;
    userId: string;
    endpoint: string;
    payload: AnalyzeEditalDto;
    latencyMs: number;
    error: string;
  }): Promise<void> {
    await this.writeEntry({
      timestamp: new Date().toISOString(),
      requestId: params.requestId ?? null,
      userId: params.userId,
      endpoint: params.endpoint,
      prompt: this.truncateForLog(params.payload.text ?? params.payload.pdfUrl ?? null),
      response: null,
      latencyMs: params.latencyMs,
      promptTokens: 0,
      responseTokens: 0,
      status: 'error',
      error: params.error,
    });
  }

  async getTodaySummary(userId?: string): Promise<AiLogSummaryDto> {
    const today = new Date().toISOString().slice(0, 10);
    const entries = (await this.readEntries()).filter((entry) => {
      const sameDay = entry.timestamp.startsWith(today);
      return sameDay && (!userId || entry.userId === userId);
    });

    if (entries.length === 0) {
      return {
        date: today,
        totalCalls: 0,
        successfulCalls: 0,
        failedCalls: 0,
        totalPromptTokens: 0,
        totalResponseTokens: 0,
        avgLatencyMs: 0,
        p95LatencyMs: 0,
      };
    }

    const latencies = entries
      .map((entry) => entry.latencyMs)
      .sort((left, right) => left - right);
    const successfulCalls = entries.filter((entry) => entry.status === 'ok').length;
    const totalPromptTokens = entries.reduce(
      (total, entry) => total + entry.promptTokens,
      0,
    );
    const totalResponseTokens = entries.reduce(
      (total, entry) => total + entry.responseTokens,
      0,
    );

    return {
      date: today,
      totalCalls: entries.length,
      successfulCalls,
      failedCalls: entries.length - successfulCalls,
      totalPromptTokens,
      totalResponseTokens,
      avgLatencyMs:
        Math.round(
          (latencies.reduce((total, value) => total + value, 0) / latencies.length) *
            100,
        ) / 100,
      p95LatencyMs: latencies[Math.max(0, Math.ceil(latencies.length * 0.95) - 1)],
    };
  }

  private async writeEntry(entry: AiAuditEntry): Promise<void> {
    await mkdir(dirname(this.logFilePath), { recursive: true });
    await appendFile(this.logFilePath, `${JSON.stringify(entry)}\n`, 'utf-8');
  }

  private async readEntries(): Promise<AiAuditEntry[]> {
    try {
      const content = await readFile(this.logFilePath, 'utf-8');
      return content
        .split('\n')
        .filter(Boolean)
        .map((line) => JSON.parse(line) as AiAuditEntry);
    } catch {
      return [];
    }
  }

  private truncateForLog(value: string | null): string | null {
    if (!value) {
      return value;
    }

    return value.length > 2000 ? `${value.slice(0, 2000)}...` : value;
  }
}
