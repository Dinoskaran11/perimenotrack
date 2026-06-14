import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { SymptomsService } from './symptoms.service';
import { SymptomsController } from './symptoms.controller';

@Module({
  imports: [PrismaModule],
  providers: [SymptomsService],
  controllers: [SymptomsController]
})
export class SymptomsModule {}
