import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../auth/auth.module';
import { SymptomsService } from './symptoms.service';
import { SymptomsController } from './symptoms.controller';

@Module({
  imports: [PrismaModule, AuthModule],
  providers: [SymptomsService],
  controllers: [SymptomsController],
  exports: [SymptomsService],
})
export class SymptomsModule {}
