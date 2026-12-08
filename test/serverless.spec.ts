import { createServer } from 'node:http';
import request from 'supertest';
import handler from '../src/serverless';
import { ROOT, loadTimeline, openZip } from './helpers';
import { join } from 'node:path';

describe('điểm vào serverless (Vercel)', () => {
  const server = createServer((req, res) => void handler(req, res));

  afterAll(() => {
    server.close();
  });

  it('GET /export/sample trả timeline mẫu', async () => {
    const res = await request(server).get('/export/sample');
    expect(res.status).toBe(200);
    expect(res.body.name).toBe('CapCut_Demo');
  });

  it('POST /export trả ZIP hợp lệ', async () => {
    const timeline = loadTimeline(join(ROOT, 'samples', 'timeline.sample.json'));
    const res = await request(server)
      .post('/export')
      .send(timeline)
      .buffer(true)
      .parse((response, done) => {
        const chunks: Buffer[] = [];
        response.on('data', (chunk: Buffer) => chunks.push(chunk));
        response.on('end', () => done(null, Buffer.concat(chunks)));
      });
    expect(res.status).toBe(200);
    expect(openZip(res.body as Buffer).getEntry('CapCut_Demo/draft_content.json')).toBeTruthy();
  });

  it('nhiều request đồng thời lúc khởi động nguội vẫn chạy đúng', async () => {
    const results = await Promise.all([1, 2, 3].map(() => request(server).get('/export/sample')));
    expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
  });
});
