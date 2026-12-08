import { Body, Controller, HttpCode, Post, StreamableFile } from '@nestjs/common';
import { CapcutExportService } from './capcut-export.service';
import type { Timeline } from './core';

@Controller('export')
export class CapcutExportController {
  constructor(private readonly service: CapcutExportService) {}

  @Post()
  @HttpCode(200)
  async export(@Body() timeline: Timeline): Promise<StreamableFile> {
    const stream = await this.service.export(timeline);
    return new StreamableFile(stream, {
      type: 'application/zip',
      disposition: `attachment; filename="${timeline.name}.zip"`,
    });
  }
}
