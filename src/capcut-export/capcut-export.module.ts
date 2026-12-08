import { Module } from '@nestjs/common';
import { CapcutExportController } from './capcut-export.controller';
import { CapcutExportService } from './capcut-export.service';

@Module({
  controllers: [CapcutExportController],
  providers: [CapcutExportService],
})
export class CapcutExportModule {}
