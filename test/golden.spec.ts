import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { assignMaterialIds, buildDraftContent, buildDraftMeta } from '../src/capcut-export/core';
import { loadTimeline, normalizeIds, sequentialIds } from './helpers';

const FIXTURES = join(__dirname, 'fixtures');
// Thời điểm tạo ghi trong file V2-D đã kiểm trên CapCut 9.9.0.4252.
const V2D_NOW_US = 1796721617763626;
const V2D_MEDIA_BYTES = 2654869 + 12886;

describe('đầu ra khớp từng byte với project V2-D đã kiểm trên CapCut', () => {
  const timeline = loadTimeline(join(FIXTURES, 'timeline.v2d.json'));
  const newId = sequentialIds();
  const ctx = { draftId: newId(), nowUs: V2D_NOW_US, newId, mediaBytes: V2D_MEDIA_BYTES };
  const materialIds = assignMaterialIds(timeline, newId);

  it('draft_content.json', () => {
    const expected = readFileSync(join(FIXTURES, 'v2d.draft_content.json'), 'utf8');
    const actual = buildDraftContent(timeline, ctx, materialIds);
    expect(normalizeIds(actual)).toBe(normalizeIds(expected));
  });

  it('phép so sánh đủ chặt: đổi 1.0 thành 1, đổi token hoặc đổi ID đều bị phát hiện', () => {
    const expected = normalizeIds(readFileSync(join(FIXTURES, 'v2d.draft_content.json'), 'utf8'));
    const actual = buildDraftContent(timeline, ctx, materialIds);
    expect(normalizeIds(actual.replace('"speed":1.0', '"speed":1'))).not.toBe(expected);
    expect(normalizeIds(actual.replace('0E685133-18CE-45ED-8CB8-2904A212EC80', '11111111-1111-4111-8111-111111111111'))).not.toBe(expected);
    expect(normalizeIds(actual.replace('"id":"00000000-0000-4000-8000-000000000003"', '"id":"00000000-0000-4000-8000-000000000001"'))).not.toBe(expected);
  });

  it('draft_meta_info.json', () => {
    const expected = readFileSync(join(FIXTURES, 'v2d.draft_meta_info.json'), 'utf8');
    const actual = buildDraftMeta(timeline, ctx, materialIds);
    expect(normalizeIds(actual)).toBe(normalizeIds(expected));
  });
});
