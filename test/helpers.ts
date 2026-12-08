import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Readable } from 'node:stream';
import AdmZip from 'adm-zip';
import { DRAFT_PATH_TOKEN, Timeline } from '../src/capcut-export/core';

export const ROOT = join(__dirname, '..');
export const MEDIA_DIR = join(ROOT, 'samples', 'media');
export const COVER = readFileSync(join(ROOT, 'samples', 'draft_cover.jpg'));

export function loadTimeline(file: string): Timeline {
  return JSON.parse(readFileSync(file, 'utf8')) as Timeline;
}

export function sequentialIds(): () => string {
  let n = 0;
  return () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
}

export async function streamToBuffer(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(Buffer.from(chunk as Buffer));
  return Buffer.concat(chunks);
}

export function openZip(buffer: Buffer): AdmZip {
  return new AdmZip(buffer);
}

/** Thay mọi UUID bằng ID#n theo thứ tự xuất hiện đầu tiên, để so sánh cấu trúc mà không phụ thuộc giá trị ngẫu nhiên. */
export function normalizeIds(text: string): string {
  const seen = new Map<string, string>();
  return text
    .split(DRAFT_PATH_TOKEN)
    .map((part) =>
      part.replace(/[0-9A-Fa-f]{8}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{4}-[0-9A-Fa-f]{12}/g, (id) => {
        const key = id.toUpperCase();
        if (!seen.has(key)) seen.set(key, `ID#${seen.size + 1}`);
        return seen.get(key) as string;
      }),
    )
    .join('TOKEN');
}
