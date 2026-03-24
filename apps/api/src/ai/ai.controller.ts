import { Body, Controller, Get, Post, Req } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../entities/user.entity';
import { AiService } from './ai.service';
import {
  AiLogSummaryDto,
  AnalyzeEditalDto,
  AnalyzeEditalResponseDto,
} from './dto/analyze-edital.dto';

@ApiTags('ai')
@ApiBearerAuth()
@Controller('ai')
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('edital/analyze')
  @ApiOperation({ summary: 'Analyze an edital through the secured AI backend' })
  analyzeEdital(
    @Body() dto: AnalyzeEditalDto,
    @CurrentUser() user: User,
    @Req() request: { requestId?: string },
  ): Promise<AnalyzeEditalResponseDto> {
    return this.aiService.analyzeEdital(dto, user, request.requestId);
  }

  @Get('logs/summary')
  @ApiOperation({ summary: 'Return today AI usage summary for the current user' })
  getLogsSummary(@CurrentUser() user: User): Promise<AiLogSummaryDto> {
    return this.aiService.getUserSummary(user);
  }
}
