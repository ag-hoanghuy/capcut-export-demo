import { join } from 'node:path';
import {
  CapcutExportError,
  FsMediaSource,
  Timeline,
  exportCapcutZip,
  validateTimeline,
} from '../src/capcut-export/core';
import { COVER, MEDIA_DIR, ROOT, loadTimeline } from './helpers';

const base = (): Timeline => loadTimeline(join(ROOT, 'samples', 'timeline.sample.json'));

describe('validateTimeline', () => {
  it('chấp nhận timeline mẫu', () => {
    expect(() => validateTimeline(base())).not.toThrow();
  });

  const cases: Array<[string, (t: Timeline) => void, RegExp]> = [
    ['tên project có ký tự lạ', (t) => (t.name = 'bad name!'), /name chỉ gồm/],
    ['fps không hợp lệ', (t) => (t.fps = 0), /fps/],
    ['asset trỏ ra ngoài bằng ..', (t) => (t.assets[0].file = '../secret.mp4'), /không được chứa/],
    ['asset dùng đường dẫn tuyệt đối', (t) => (t.assets[0].file = 'C:/x/video.mp4'), /đường dẫn tương đối/],
    ['asset dùng dấu \\', (t) => (t.assets[0].file = 'a\\video.mp4'), /đường dẫn tương đối/],
    ['trùng tên file media', (t) => (t.assets[1].file = 'sub/video_test_8s.mp4'), /Trùng tên file/],
    ['video thiếu durationMs', (t) => delete t.assets[0].durationMs, /durationMs/],
    ['clip trỏ asset không tồn tại', (t) => ((t.tracks[0].clips[0] as { assetId: string }).assetId = 'nope'), /không có trong assets/],
    ['đoạn cắt vượt quá video', (t) => (t.tracks[0].clips[0].durationMs = 9000), /vượt quá/],
    ['clip chồng nhau trong cùng track', (t) => t.tracks[2].clips.push({ text: 'b', startMs: 2000, durationMs: 1000 } as never), /chồng lên nhau/],
    ['text rỗng', (t) => ((t.tracks[2].clips[0] as { text: string }).text = ''), /text không được rỗng/],
    ['màu sai định dạng', (t) => ((t.tracks[2].clips[0] as { color?: string }).color = 'red'), /#RRGGBB/],
    ['startMs âm', (t) => (t.tracks[1].clips[0].startMs = -1), /startMs/],
    ['không có track', (t) => (t.tracks = []), /tracks/],
  ];

  it.each(cases)('từ chối: %s', (_label, mutate, pattern) => {
    const timeline = base();
    mutate(timeline);
    expect(() => validateTimeline(timeline)).toThrow(CapcutExportError);
    expect(() => validateTimeline(timeline)).toThrow(pattern);
  });
});

describe('exportCapcutZip với media lỗi', () => {
  it('báo lỗi rõ khi file media không tồn tại', async () => {
    const timeline = base();
    timeline.assets[0].file = 'missing.mp4';
    await expect(
      exportCapcutZip(timeline, { cover: COVER, mediaSource: new FsMediaSource(MEDIA_DIR) }),
    ).rejects.toThrow(/Không đọc được file media/);
  });

  it('FsMediaSource chặn đường dẫn thoát khỏi thư mục gốc', async () => {
    const source = new FsMediaSource(MEDIA_DIR);
    await expect(source.size('../draft_cover.jpg')).rejects.toThrow(/ngoài thư mục media/);
  });
});
