import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Readable } from 'node:stream';
import { BadRequestException, Injectable } from '@nestjs/common';
import { CapcutExportError, FsMediaSource, Timeline, exportCapcutZip } from './core';

@Injectable()
export class CapcutExportService {
  private readonly mediaSource = new FsMediaSource(process.env.MEDIA_DIR ?? join(process.cwd(), 'samples', 'media'));
  private readonly coverPath = process.env.COVER_PATH ?? join(process.cwd(), 'samples', 'draft_cover.jpg');

  /** Timeline mẫu cho trang demo. */
  async sampleTimeline(): Promise<Timeline> {
    const file = process.env.SAMPLE_TIMELINE ?? join(process.cwd(), 'samples', 'timeline.sample.json');
    return JSON.parse(await readFile(file, 'utf8')) as Timeline;
  }

  async export(timeline: Timeline): Promise<Readable> {
    try {
      const cover = await readFile(this.coverPath);
      return await exportCapcutZip(timeline, { cover, mediaSource: this.mediaSource });
    } catch (error) {
      if (error instanceof CapcutExportError) throw new BadRequestException(error.message);
      throw error;
    }
  }
}
