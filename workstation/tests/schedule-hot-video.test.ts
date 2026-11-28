import assert from 'node:assert/strict';
import test from 'node:test';
import { nextDueHotVideo } from '../packages/core/src/schedule/clock.ts';
import { customTopicOf, formatHotVideoLogName } from '../packages/core/src/schedule/runner-hot-video.ts';
import { buildSfxCues, extractGoldenQuote, panelStarts, HOT_CANVAS } from '../packages/core/src/schedule/hot-compose.ts';
import { bgmMoodFromFileName, moodFromTheme, BGM_MOOD_TAGS } from '../packages/core/src/schedule/hot-bgm.ts';
import { DEFAULT_HOT_VIDEO_PLAN, type HotVideoPlan } from '../packages/core/src/schedule/types.ts';
import { validateHotVideoSchedulePatch } from '../packages/core/src/schedule/validate.ts';
import { mapCharacterKeyToSpeakerId } from '../packages/core/src/comic/hot-dub.ts';

test('nextDueHotVideo 间隔 12 小时对齐网格', () => {
  const plan: HotVideoPlan = { ...DEFAULT_HOT_VIDEO_PLAN, enabled: true };
  const now = new Date(2026, 10, 19, 7, 0, 0, 0);
  const due = nextDueHotVideo(plan, now);
  assert.ok(due);
  assert.equal(due!.getHours(), 12);
});

test('validateHotVideoSchedulePatch', () => {
  assert.equal(validateHotVideoSchedulePatch({ intervalHours: 0 }), '间隔小时须在 1–24 之间');
  assert.equal(validateHotVideoSchedulePatch({ videoSize: 'square' as 'vertical' }), '画面比例须为 vertical 或 horizontal');
  assert.equal(validateHotVideoSchedulePatch({ intervalHours: 12, videoSize: 'vertical' }), null);
});

test('formatHotVideoLogName 格式', () => {
  const name = formatHotVideoLogName(new Date(2026, 10, 19, 9, 5, 0, 0));
  assert.match(name, /^hot-video-20261119-0905\.log$/);
});

test('HOT_CANVAS 9:16 字幕带 360', () => {
  assert.equal(HOT_CANVAS.width, 1080);
  assert.equal(HOT_CANVAS.height, 1920);
  assert.equal(HOT_CANVAS.band, 360);
  assert.equal(HOT_CANVAS.imageHeight, 1560);
});

test('buildSfxCues 片头 chime + 翻页 whoosh + 金句 ding', () => {
  const durs = Array(8).fill(2.5);
  const cues = buildSfxCues(durs, 0);
  assert.ok(cues.some((c) => c.kind === 'chime' && c.at === 0));
  assert.ok(cues.filter((c) => c.kind === 'whoosh').length >= 3);
  assert.ok(cues.some((c) => c.kind === 'boom'));
  assert.ok(cues.some((c) => c.kind === 'ding'));
});

test('panelStarts 累计时间轴', () => {
  const starts = panelStarts([2, 3, 4], 0.5);
  assert.deepEqual(starts, [0, 1.5, 4]);
});

test('extractGoldenQuote 取第 4 页末句', () => {
  const script = {
    title: '标题',
    theme: '主题',
    characterTags: ['hanami_saki'],
    styleTag: 'comic_panel',
    negativeTag: 'panel_duo',
    confirmed: { theme: true, outline: true, plot: true, prompts: true },
    pages: [
      { beat: '', plot: '', panels: [{ id: 'p01', scene: 'a', dialogue: [] }, { id: 'p02', scene: 'b', dialogue: [] }] },
      { beat: '', plot: '', panels: [{ id: 'p03', scene: 'c', dialogue: [] }, { id: 'p04', scene: 'd', dialogue: [] }] },
      { beat: '', plot: '', panels: [{ id: 'p05', scene: 'e', dialogue: [] }, { id: 'p06', scene: 'f', dialogue: [] }] },
      {
        beat: '',
        plot: '',
        panels: [
          { id: 'p07', scene: 'g', dialogue: [] },
          { id: 'p08', scene: 'h', dialogue: [{ speaker: 'hanami_saki', text: 'x', zh: '金句在这里' }] },
        ],
      },
    ],
  };
  assert.equal(extractGoldenQuote(script), '金句在这里');
});

test('bgmMoodFromFileName 关键词映射', () => {
  assert.ok(bgmMoodFromFileName('sud_music_general_bgm_adv_comical-001.mp3').includes('comical'));
  assert.ok(bgmMoodFromFileName('sud_music_general_bgm_adv_emotional-001.mp3').includes('emotional'));
  assert.equal(moodFromTheme('搞笑日常', ''), 'comical');
  assert.ok(BGM_MOOD_TAGS.comical.includes('happy'));
});

test('mapCharacterKeyToSpeakerId', () => {
  assert.equal(mapCharacterKeyToSpeakerId('hanami_saki'), 'saki');
  assert.equal(mapCharacterKeyToSpeakerId('hanami_ume'), 'ume');
  assert.equal(mapCharacterKeyToSpeakerId('fujita_kotone'), 'kotone');
  assert.equal(mapCharacterKeyToSpeakerId('temari'), 'temari');
  assert.equal(mapCharacterKeyToSpeakerId('unknown_x'), null);
});

test('customTopicOf：填了题目就跳过热点池，设定拼在标题后', () => {
  const base: HotVideoPlan = { ...DEFAULT_HOT_VIDEO_PLAN, enabled: true };
  assert.equal(customTopicOf(base), null, '没填自定义就该走热点池');

  const plan: HotVideoPlan = {
    ...base,
    custom: { title: '一年二班 · UNO 大逃杀', note: '三个人玩 UNO', cast: ['a', 'b'], lora: 'random' },
  };
  const topic = customTopicOf(plan, new Date(2026, 10, 23, 9, 0, 0));
  assert.ok(topic);
  assert.equal(topic!.source, 'custom');
  assert.match(topic!.title, /^一年二班 · UNO 大逃杀/);
  assert.match(topic!.title, /【设定补充】三个人玩 UNO/);
  assert.equal(topic!.date, '2026-11-23');
  assert.equal(topic!.state, 'pending');
  /*
   * id 的尾巴会被拿去当项目名（hot-MMDD-<id 尾 6 位>），
   * 所以标题里的标点（Re;IRIS 的分号）必须被吃掉，否则建项目报「项目名不合法」。
   */
  const tail = topic!.id.slice(-6);
  assert.match(tail, /^[A-Za-z0-9_一-龥-]+$/, `项目名片段不合法：${tail}`);

  const punctuated = customTopicOf(
    { ...base, custom: { title: '初星学园 Re;IRIS · UNO 对决' } },
    new Date(2026, 10, 23, 9, 0, 0),
  );
  assert.doesNotMatch(punctuated!.id, /[;:·、。，\s]/, `id 里不该留标点：${punctuated!.id}`);
});

test('validateHotVideoSchedulePatch：自定义题目必填且有长度上限', () => {
  assert.match(String(validateHotVideoSchedulePatch({ custom: { title: '  ' } })), /不能为空/);
  assert.match(String(validateHotVideoSchedulePatch({ custom: { title: 'x'.repeat(121) } })), /120/);
  assert.equal(validateHotVideoSchedulePatch({ custom: { title: 'UNO 大逃杀', note: '设定' } }), null);
});
