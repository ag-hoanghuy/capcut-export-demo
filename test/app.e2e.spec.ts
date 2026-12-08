import { join } from 'node:path';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { ROOT, loadTimeline, openZip } from './helpers';

describe('POST /export', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('trả về ZIP tải được cho timeline mẫu', async () => {
    const timeline = loadTimeline(join(ROOT, 'samples', 'timeline.sample.json'));
    const res = await request(app.getHttpServer())
      .post('/export')
      .send(timeline)
      .buffer(true)
      .parse((response, done) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => done(null, Buffer.concat(chunks)));
      });

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('application/zip');
    expect(res.headers['content-disposition']).toContain('CapCut_Demo.zip');
    const zip = openZip(res.body as Buffer);
    expect(zip.getEntry('CapCut_Demo/draft_content.json')).toBeTruthy();
    expect(zip.getEntry('CapCut_Demo/media/video_test_8s.mp4')).toBeTruthy();
  });

  it('trả 400 kèm lý do khi timeline sai', async () => {
    const timeline = loadTimeline(join(ROOT, 'samples', 'timeline.sample.json'));
    timeline.fps = 0;
    const res = await request(app.getHttpServer()).post('/export').send(timeline);
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).toContain('fps');
  });

  it('trả 400 khi media không tồn tại, không lộ đường dẫn máy chủ', async () => {
    const timeline = loadTimeline(join(ROOT, 'samples', 'timeline.sample.json'));
    timeline.assets[0].file = 'missing.mp4';
    const res = await request(app.getHttpServer()).post('/export').send(timeline);
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).not.toContain(ROOT.replace(/\\/g, '\\\\'));
  });
});
