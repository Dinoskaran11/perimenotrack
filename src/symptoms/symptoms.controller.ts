import { Controller, Post, Get, Body, Query, UseGuards, Request } from '@nestjs/common';
import * as symptomsService from './symptoms.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('symptoms')
@UseGuards(JwtAuthGuard)
export class SymptomsController {
  constructor(private symptoms: symptomsService.SymptomsService) {}

  @Post()
  log(@Request() req, @Body() dto: symptomsService.LogSymptomDto) {
    return this.symptoms.log(req.user.userId, dto);
  }

  @Get()
  findAll(
    @Request() req,
    @Query('page') page = '1',
    @Query('limit') limit = '20',
  ) {
    return this.symptoms.findAll(req.user.userId, +page, +limit);
  }
}