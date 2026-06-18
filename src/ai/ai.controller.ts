import { Controller, Post, Body, Res, UseGuards, Request } from '@nestjs/common';
import type { Response } from 'express';
import { AiService } from './ai.service';
import type { ChatDto } from './dto/chat.dto';
import { SymptomsService } from '../symptoms/symptoms.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('ai')
@UseGuards(JwtAuthGuard)
export class AiController {
  constructor(
    private ai: AiService,
    private symptoms: SymptomsService,
  ) {}

  @Post('weekly-summary')
  async weeklySummary(@Request() req) {
    try {
      const recent = await this.symptoms.findLast7Days(req.user.userId);
      return this.ai.weeklyInsight(recent);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal server error';
      return { error: msg };
    }
  }

  @Post('chat')
  async chat(
    @Request() req,
    @Body() dto: ChatDto,
    @Res() res: Response,
  ) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    try {
      const stream = this.ai.chatStream(dto.message, dto.history ?? []);
      for await (const chunk of stream) {
        res.write(`data: ${JSON.stringify({ text: chunk })}\n\n`);
      }
      res.write('data: [DONE]\n\n');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Internal server error';
      res.write(`data: ${JSON.stringify({ error: msg })}\n\n`);
    } finally {
      res.end();
    }
  }
}