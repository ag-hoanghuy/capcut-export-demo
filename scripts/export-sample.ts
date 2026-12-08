import { createWriteStream, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { FsMediaSource, Timeline, exportCapcutZip } from '../src/capcut-export/core';

async function main(): Promise<void> {
  const root = join(__dirname, '..');
  const timelineFile = process.argv[2] ?? join(root, 'samples', 'timeline.sample.json');
  const timeline = JSON.parse(readFileSync(timelineFile, 'utf8')) as Timeline;

  const zip = await exportCapcutZip(timeline, {
    cover: readFileSync(join(root, 'samples', 'draft_cover.jpg')),
    mediaSource: new FsMediaSource(join(root, 'samples', 'media')),
  });

  mkdirSync(join(root, 'out'), { recursive: true });
  const target = join(root, 'out', `${timeline.name}.zip`);
  await pipeline(zip, createWriteStream(target));
  console.log(`Đã tạo ${target}`);
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
