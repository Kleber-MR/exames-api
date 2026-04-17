import { Module } from '@nestjs/common';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ExamesController } from './exames.controller';
import { ExamesService } from './exames.service';

@Module({
  imports: [PrismaModule],
  controllers: [ExamesController],
  providers: [ExamesService],
})
export class ExamesModule {}
