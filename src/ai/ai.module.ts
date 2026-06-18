import { Module } from '@nestjs/common';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';
import { SymptomsModule } from '../symptoms/symptoms.module';

@Module({
  imports: [SymptomsModule],
  providers: [AiService],
  controllers: [AiController],
})
export class AiModule {}
