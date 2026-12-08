import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractGroundingSources,
  filterBriefingItems,
  formatBriefingAsMarkdown,
  isQuotaOrRateLimitError,
  normalizeVietnamese,
  parseBriefingResponse,
  searchBriefings,
  shouldTriggerAutoBriefing,
} from './briefingLogic';
import type { BriefingSettings, DailyBriefing, TrackedTopic } from '../types/briefing';

const sampleTopics: TrackedTopic[] = [
  {
    id: 'topic-ai',
    name: 'Trí tuệ nhân tạo & Công nghệ',
    keywords: 'LLM, chip AI, tự động hóa',
    priority: 'high',
    active: true,
    createdAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'topic-macro',
    name: 'Kinh tế & Vĩ mô Việt Nam',
    keywords: 'lãi suất, FDI, xuất khẩu',
    priority: 'high',
    active: true,
    createdAt: '2026-12-01T00:00:00.000Z',
  },
];

const baseSettings: BriefingSettings = {
  autoRunEnabled: true,
  autoRunTime: '07:00',
  autoRunOnOpen: true,
  timezone: 'Asia/Ho_Chi_Minh',
  length: 'standard',
  tone: 'executive',
  languageStyle: 'vi',
  readerName: 'Cá nhân',
};

test('normalizeVietnamese strips diacritics cleanly for search', () => {
  assert.equal(normalizeVietnamese('Kinh tế & Đầu tư Đặc biệt'), 'kinh te & dau tu dac biet');
});

test('extractGroundingSources deduplicates URLs and extracts clean domains', () => {
  const sources = extractGroundingSources([
    { web: { uri: 'https://www.reuters.com/tech/ai-chips', title: 'Reuters Tech' } },
    { web: { uri: 'https://www.reuters.com/tech/ai-chips', title: 'Duplicate' } },
    { web: { uri: 'https://vnexpress.net/kinh-doanh/fdi-2026', title: 'VnExpress' } },
  ]);
  assert.equal(sources.length, 2);
  assert.equal(sources[0].domain, 'reuters.com');
  assert.equal(sources[1].domain, 'vnexpress.net');
});

test('parseBriefingResponse parses fenced JSON and merges grounding citations', () => {
  const raw = `\`\`\`json
  {
    "title": "Báo cáo sáng: Hạ tầng AI và dòng vốn FDI",
    "subtitle": "Tổng hợp diễn biến nổi bật trong 24 giờ qua",
    "executiveOverview": [
      "Các tập đoàn bán dẫn mở rộng đầu tư chuỗi đóng gói tại Đông Nam Á.",
      "Tăng trưởng xuất khẩu công nghệ cao duy trì mức hai chữ số."
    ],
    "leadStory": {
      "topicName": "Trí tuệ nhân tạo & Công nghệ",
      "headline": "Làn sóng đầu tư trung tâm dữ liệu AI bước vào chu kỳ tối ưu điện năng",
      "summary": "Nhiều nhà cung cấp hạ tầng công bố thế hệ máy chủ tiết kiệm 35% điện năng.",
      "whyItMatters": "Chi phí vận hành giảm giúp doanh nghiệp vừa và nhỏ dễ tiếp cận mô hình lớn.",
      "keyMetric": "-35% điện năng tiêu thụ",
      "sourceName": "Reuters",
      "publishedLabel": "2 giờ trước"
    },
    "items": [
      {
        "topicName": "Kinh tế & Vĩ mô Việt Nam",
        "headline": "Vốn FDI giải ngân tiếp tục tập trung vào chế biến chế tạo",
        "summary": "Lũy kế 11 tháng đạt mức kỷ lục mới với tỷ trọng lớn từ nhóm điện tử.",
        "whyItMatters": "Củng cố nguồn cung ngoại tệ và việc làm chất lượng cao.",
        "keyMetric": "+8.4% so với cùng kỳ",
        "sourceName": "VnExpress",
        "publishedLabel": "4 giờ trước"
      }
    ],
    "watchSignals": [
      { "label": "Tỷ giá trung tâm", "value": "Ổn định", "note": "Biên độ dao động hẹp" }
    ]
  }
  \`\`\``;

  const briefing = parseBriefingResponse({
    rawText: raw,
    groundingChunks: [
      { web: { uri: 'https://www.reuters.com/technology/ai-power', title: 'Reuters AI Power' } },
      { web: { uri: 'https://vnexpress.net/kinh-doanh/fdi', title: 'VnExpress FDI' } },
    ],
    topics: sampleTopics,
    editionNumber: 145,
    generationMode: 'manual',
    now: new Date('2026-12-06T07:30:00'),
  });

  assert.equal(briefing.editionNumber, 145);
  assert.equal(briefing.dateKey, '2026-12-06');
  assert.equal(briefing.leadStory.topicId, 'topic-ai');
  assert.equal(briefing.items.length, 1);
  assert.equal(briefing.items[0].topicId, 'topic-macro');
  assert.equal(briefing.sources.length, 2);
  assert.equal(briefing.watchSignals.length, 1);
});

test('shouldTriggerAutoBriefing respects schedule time and skips duplicate runs', () => {
  const beforeSchedule = new Date('2026-12-06T06:45:00');
  assert.equal(
    shouldTriggerAutoBriefing({
      settings: baseSettings,
      existingBriefings: [],
      now: beforeSchedule,
      lastAutoRunDate: null,
    }),
    false
  );

  const afterSchedule = new Date('2026-12-06T07:05:00');
  assert.equal(
    shouldTriggerAutoBriefing({
      settings: baseSettings,
      existingBriefings: [],
      now: afterSchedule,
      lastAutoRunDate: null,
    }),
    true
  );

  assert.equal(
    shouldTriggerAutoBriefing({
      settings: baseSettings,
      existingBriefings: [],
      now: afterSchedule,
      lastAutoRunDate: '2026-12-06',
    }),
    false
  );

  // Respects pausedDateKey after a 429 quota hit
  assert.equal(
    shouldTriggerAutoBriefing({
      settings: baseSettings,
      existingBriefings: [],
      now: afterSchedule,
      lastAutoRunDate: null,
      pausedDateKey: '2026-12-06',
    }),
    false
  );

  // Respects cooldownUntilMs after a transient failure
  assert.equal(
    shouldTriggerAutoBriefing({
      settings: baseSettings,
      existingBriefings: [],
      now: afterSchedule,
      lastAutoRunDate: null,
      cooldownUntilMs: afterSchedule.getTime() + 60_000,
    }),
    false
  );
});

test('isQuotaOrRateLimitError identifies 429 RESOURCE_EXHAUSTED errors cleanly', () => {
  assert.equal(
    isQuotaOrRateLimitError(
      new Error('{"error":{"code":429,"status":"RESOURCE_EXHAUSTED"}}')
    ),
    true
  );
  assert.equal(isQuotaOrRateLimitError(new Error('Network timeout')), false);
});

test('filterBriefingItems, searchBriefings, and formatBriefingAsMarkdown work accurately', () => {
  const briefing: DailyBriefing = {
    id: 'b-1',
    editionNumber: 142,
    dateKey: '2026-12-06',
    dateDisplay: 'Chủ nhật, 06/12/2026',
    generatedAt: '2026-12-06T07:00:00.000Z',
    generationMode: 'sample',
    readMinutes: 4,
    title: 'Bản tin sáng: Bán dẫn và Năng lượng',
    subtitle: 'Tóm tắt chiến lược hằng ngày',
    executiveOverview: ['Điểm nhấn một về chip AI.'],
    leadStory: {
      id: 'i-1',
      topicId: 'topic-ai',
      topicName: 'Trí tuệ nhân tạo & Công nghệ',
      headline: 'Chip AI thế hệ mới ra mắt',
      summary: 'Hiệu năng suy luận tăng gấp đôi.',
      whyItMatters: 'Giảm mạnh chi phí triển khai thực tế.',
      sourceName: 'TechCrunch',
      sourceUrl: 'https://techcrunch.com/chip',
      publishedLabel: 'Hôm nay',
    },
    items: [
      {
        id: 'i-2',
        topicId: 'topic-macro',
        topicName: 'Kinh tế & Vĩ mô Việt Nam',
        headline: 'Xuất khẩu phần mềm tăng trưởng mạnh',
        summary: 'Thị trường Nhật Bản và Mỹ dẫn dắt đơn hàng mới.',
        whyItMatters: 'Mở rộng biên lợi nhuận ngành dịch vụ số.',
        sourceName: 'CafeF',
        publishedLabel: 'Hôm nay',
      },
    ],
    watchSignals: [{ label: 'FDI công nghệ', value: '+12%', note: 'Quý 4' }],
    sources: [{ id: 's-1', title: 'TechCrunch', url: 'https://techcrunch.com/chip', domain: 'techcrunch.com' }],
    topicsCovered: ['Trí tuệ nhân tạo & Công nghệ', 'Kinh tế & Vĩ mô Việt Nam'],
  };

  const filtered = filterBriefingItems(briefing, 'Kinh tế & Vĩ mô Việt Nam');
  assert.equal(filtered.leadMatches, false);
  assert.equal(filtered.items.length, 1);

  const found = searchBriefings([briefing], 'xuat khau phan mem');
  assert.equal(found.length, 1);
  assert.equal(searchBriefings([briefing], 'khong-ton-tai').length, 0);

  const md = formatBriefingAsMarkdown(briefing);
  assert.ok(md.includes('# Bản tin sáng: Bán dẫn và Năng lượng'));
  assert.ok(md.includes('## Tóm tắt điều hành'));
  assert.ok(md.includes('[1] TechCrunch — https://techcrunch.com/chip'));
});
