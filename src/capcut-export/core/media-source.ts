import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import type { Readable } from 'node:stream';
import { CapcutExportError, MediaSource } from './types';

/** Đọc media từ một thư mục trên đĩa. Chặn đường dẫn thoát khỏi thư mục gốc. */
export class FsMediaSource implements MediaSource {
  private readonly root: string;

  constructor(rootDir: string) {
    this.root = resolve(rootDir);
  }

  private resolveFile(file: string): string {
    const full = resolve(this.root, file);
    if (full !== this.root && !full.startsWith(this.root + sep)) {
      throw new CapcutExportError(`File nằm ngoài thư mục media: ${file}`);
    }
    return full;
  }

  async size(file: string): Promise<number> {
    try {
      const info = await stat(this.resolveFile(file));
      if (!info.isFile()) throw new Error('not a file');
      return info.size;
    } catch (error) {
      if (error instanceof CapcutExportError) throw error;
      throw new CapcutExportError(`Không đọc được file media: ${file}`);
    }
  }

  open(file: string): Readable {
    return createReadStream(this.resolveFile(file));
  }
}
