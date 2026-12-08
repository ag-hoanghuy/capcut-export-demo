import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FsMediaSource, exportCapcutZip } from '../src/capcut-export/core';
import { COVER, MEDIA_DIR, ROOT, loadTimeline, openZip, streamToBuffer } from './helpers';

describe('exportCapcutZip', () => {
  const timeline = loadTimeline(join(ROOT, 'samples', 'timeline.sample.json'));

  async function exportSample() {
    const stream = await exportCapcutZip(timeline, { cover: COVER, mediaSource: new FsMediaSource(MEDIA_DIR) });
    return openZip(await streamToBuffer(stream));
  }

  it('ZIP có đúng cấu trúc: hướng dẫn + một thư mục project', async () => {
    const zip = await exportSample();
    const names = zip.getEntries().map((entry) => entry.entryName).sort();
    expect(names).toEqual([
      'CapCut_Demo/draft_content.json',
      'CapCut_Demo/draft_cover.jpg',
      'CapCut_Demo/draft_meta_info.json',
      'CapCut_Demo/media/image_overlay.png',
      'CapCut_Demo/media/video_test_8s.mp4',
      'HUONG-DAN.txt',
    ]);
  });

  it('media và ảnh bìa trong ZIP giống hệt file nguồn', async () => {
    const zip = await exportSample();
    for (const file of ['video_test_8s.mp4', 'image_overlay.png']) {
      const inZip = zip.getEntry(`CapCut_Demo/media/${file}`)?.getData();
      expect(inZip?.equals(readFileSync(join(MEDIA_DIR, file)))).toBe(true);
    }
    expect(zip.getEntry('CapCut_Demo/draft_cover.jpg')?.getData().equals(COVER)).toBe(true);
  });

  it('JSON hợp lệ, mọi tham chiếu đều có đích, không lộ đường dẫn máy dựng', async () => {
    const zip = await exportSample();
    const contentText = zip.readAsText('CapCut_Demo/draft_content.json');
    const metaText = zip.readAsText('CapCut_Demo/draft_meta_info.json');
    const content = JSON.parse(contentText);
    const meta = JSON.parse(metaText);

    const materialIds = new Set<string>();
    for (const list of Object.values(content.materials) as Array<Array<{ id: string }>>) {
      for (const item of list) materialIds.add(item.id);
    }
    const trackIds = new Set<string>();
    for (const track of content.tracks) {
      expect(trackIds.has(track.id)).toBe(false);
      trackIds.add(track.id);
      for (const segment of track.segments) {
        expect(materialIds.has(segment.material_id)).toBe(true);
        for (const ref of segment.extra_material_refs) expect(materialIds.has(ref)).toBe(true);
      }
    }
    const metaIds = meta.draft_materials[0].value.map((item: { id: string }) => item.id);
    const videoIds = content.materials.videos.map((item: { id: string }) => item.id);
    expect(metaIds).toEqual(videoIds);

    for (const text of [contentText, metaText]) {
      expect(text).not.toMatch(/[A-Za-z]:[\\/]/);
      expect(text).not.toContain('Users');
    }
    expect(content.duration).toBe(8_000_000);
    expect(content.materials.videos.map((v: { path: string }) => v.path)).toEqual([
      '##_draftpath_placeholder_0E685133-18CE-45ED-8CB8-2904A212EC80_##/media/video_test_8s.mp4',
      '##_draftpath_placeholder_0E685133-18CE-45ED-8CB8-2904A212EC80_##/media/image_overlay.png',
    ]);
    expect(meta.draft_materials[0].value.map((v: { file_Path: string }) => v.file_Path)).toEqual([
      './media/video_test_8s.mp4',
      './media/image_overlay.png',
    ]);
  });

  it('text tiếng Việt được giữ nguyên và range tính theo ký tự', async () => {
    const zip = await exportSample();
    const content = JSON.parse(zip.readAsText('CapCut_Demo/draft_content.json'));
    const inner = JSON.parse(content.materials.texts[0].content);
    expect(inner.text).toBe('Xin chào CapCut\nSửa được chữ này');
    expect(inner.styles[0].range).toEqual([0, 32]);
  });

  it('mỗi lần xuất sinh ID mới nhưng cấu trúc giống nhau', async () => {
    const a = (await exportSample()).readAsText('CapCut_Demo/draft_content.json');
    const b = (await exportSample()).readAsText('CapCut_Demo/draft_content.json');
    expect(a).not.toBe(b);
    expect(JSON.parse(a).tracks.length).toBe(JSON.parse(b).tracks.length);
  });
});
