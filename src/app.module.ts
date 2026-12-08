import { Module } from '@nestjs/common';
import { CapcutExportModule } from './capcut-export/capcut-export.module';

@Module({ imports: [CapcutExportModule] })
export class AppModule {}
