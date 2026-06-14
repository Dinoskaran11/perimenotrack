import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface LogSymptomDto {
  mood: number;
  energy: number;
  sleep: number;
  hotFlashes: number;
  pain: number;
  notes?: string;
  loggedAt?: string;
}

@Injectable()
export class SymptomsService {
  constructor(private prisma: PrismaService) {}

  async log(userId: string, dto: LogSymptomDto) {
    return this.prisma.symptom.create({
      data: {
        userId,
        mood:       Math.min(10, Math.max(1, dto.mood)),
        energy:     Math.min(10, Math.max(1, dto.energy)),
        sleep:      Math.min(10, Math.max(1, dto.sleep)),
        hotFlashes: Math.min(10, Math.max(1, dto.hotFlashes)),
        pain:       Math.min(10, Math.max(1, dto.pain)),
        notes:      dto.notes,
        loggedAt:   dto.loggedAt ? new Date(dto.loggedAt) : new Date(),
      },
    });
  }

  async findAll(userId: string, page = 1, limit = 20) {
    const skip = (page - 1) * limit;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.symptom.findMany({
        where: { userId },
        orderBy: { loggedAt: 'desc' },
        skip,
        take: limit,
      }),
      this.prisma.symptom.count({ where: { userId } }),
    ]);
    return {
      items,
      meta: { total, page, limit, pages: Math.ceil(total / limit) },
    };
  }

  async findLast7Days(userId: string) {
    const since = new Date();
    since.setDate(since.getDate() - 7);
    return this.prisma.symptom.findMany({
      where: { userId, loggedAt: { gte: since } },
      orderBy: { loggedAt: 'asc' },
    });
  }
}