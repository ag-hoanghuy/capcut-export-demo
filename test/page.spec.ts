import { join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { validateTimeline } from '../src/capcut-export/core';
import { ROOT, loadTimeline } from './helpers';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { layoutTimeline } = require(join(ROOT, 'public', 'app.js')) as {
  layoutTimeline: (t: unknown) => {
    totalMs: number;
    rows: Array<{ name: string; clips: Array<{ kind: string; label: string; left: number; width: number }> }>;
  };
};

describe('layoutTimeline (logic của trang demo)', () => {
  const layout = layoutTimeline(loadTimeline(join(ROOT, 'samples', 'timeline.sample.json')));

  it('tổng thời lượng bằng clip kết thúc muộn nhất', () => {
    expect(layout.totalMs).toBe(8000);
  });

  it('lớp trên cùng ở hàng đầu (đảo thứ tự track)', () => {
    expect(layout.rows.map((row) => row.name)).toEqual([
      '03 EDITABLE TEXT - 1s to 7s',
      '02 IMAGE - 2s to 6s',
      '01 VIDEO - 0s to 8s',
    ]);
  });

  it('vị trí và loại clip đúng', () => {
    const [text, image, video] = layout.rows.map((row) => row.clips[0]);
    expect(video).toMatchObject({ kind: 'video', label: 'video_test_8s.mp4', left: 0, width: 100 });
    expect(image).toMatchObject({ kind: 'image', label: 'image_overlay.png', left: 25, width: 50 });
    expect(text).toMatchObject({ kind: 'text', label: 'Xin chào CapCut', left: 12.5, width: 75 });
  });

  it('không chia cho 0 khi timeline rỗng', () => {
    expect(layoutTimeline({ tracks: [{ kind: 'text', clips: [] }] })).toEqual({
      totalMs: 0,
      rows: [{ name: 'Track 1', clips: [] }],
    });
  });
});

describe('trang demo qua HTTP', () => {
  let app: NestExpressApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET / trả về trang HTML và các file đi kèm', async () => {
    const page = await request(app.getHttpServer()).get('/');
    expect(page.status).toBe(200);
    expect(page.text).toContain('Xuất sang CapCut');
    for (const file of ['/app.js', '/style.css']) {
      expect((await request(app.getHttpServer()).get(file)).status).toBe(200);
    }
  });

  it('GET /export/sample trả về timeline mẫu hợp lệ', async () => {
    const res = await request(app.getHttpServer()).get('/export/sample');
    expect(res.status).toBe(200);
    expect(() => validateTimeline(res.body)).not.toThrow();
  });
});
