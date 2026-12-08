import type {
  BriefingItem,
  BriefingSettings,
  BriefingSource,
  DailyBriefing,
  TrackedTopic,
  WatchSignal,
} from '../types/briefing.ts';

export interface GroundingChunkLike {
  web?: {
    uri?: string;
    title?: string;
  };
}

export function extractDomain(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./, '');
  } catch {
    return 'nguon-tin';
  }
}

export function normalizeVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function getDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatVietnameseDate(date: Date = new Date()): string {
  const weekdays = [
    'Chủ nhật',
    'Thứ Hai',
    'Thứ Ba',
    'Thứ Tư',
    'Thứ Năm',
    'Thứ Sáu',
    'Thứ Bảy',
  ];
  const dayName = weekdays[date.getDay()];
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${dayName}, ${day}/${month}/${year}`;
}

export function isQuotaOrRateLimitError(error: unknown): boolean {
  const text =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : typeof error === 'string'
      ? error
      : JSON.stringify(error ?? '');
  return (
    text.includes('RESOURCE_EXHAUSTED') ||
    text.includes('429') ||
    text.toLowerCase().includes('quota') ||
    text.toLowerCase().includes('rate limit')
  );
}

export function shouldTriggerAutoBriefing(params: {
  settings: BriefingSettings;
  existingBriefings: DailyBriefing[];
  now: Date;
  lastAutoRunDate: string | null;
  pausedDateKey?: string | null;
  cooldownUntilMs?: number | null;
}): boolean {
  const {
    settings,
    existingBriefings,
    now,
    lastAutoRunDate,
    pausedDateKey,
    cooldownUntilMs,
  } = params;
  if (!settings.autoRunEnabled) return false;

  const todayKey = getDateKey(now);
  if (lastAutoRunDate === todayKey) return false;
  if (pausedDateKey === todayKey) return false;
  if (cooldownUntilMs && now.getTime() < cooldownUntilMs) return false;

  const alreadyHasLiveToday = existingBriefings.some(
    (b) => b.dateKey === todayKey && b.generationMode !== 'sample'
  );
  if (alreadyHasLiveToday) return false;

  const [schedHourStr, schedMinStr] = settings.autoRunTime.split(':');
  const schedHour = Number(schedHourStr);
  const schedMin = Number(schedMinStr);
  if (Number.isNaN(schedHour) || Number.isNaN(schedMin)) return false;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const scheduledMinutes = schedHour * 60 + schedMin;

  return currentMinutes >= scheduledMinutes;
}

export function extractGroundingSources(chunks?: GroundingChunkLike[]): BriefingSource[] {
  if (!Array.isArray(chunks)) return [];
  const seen = new Set<string>();
  const sources: BriefingSource[] = [];

  for (const chunk of chunks) {
    const uri = chunk?.web?.uri?.trim();
    if (!uri || seen.has(uri)) continue;
    seen.add(uri);
    const domain = extractDomain(uri);
    const title = chunk?.web?.title?.trim() || domain;
    sources.push({
      id: `src-${sources.length + 1}`,
      title,
      url: uri,
      domain,
    });
  }

  return sources;
}

function extractJsonBlock(rawText: string): string {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch && fencedMatch[1]) {
    return fencedMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function matchTopicId(topicName: string, topics: TrackedTopic[]): string {
  const normalized = normalizeVietnamese(topicName);
  const exact = topics.find((t) => normalizeVietnamese(t.name) === normalized);
  if (exact) return exact.id;
  const partial = topics.find(
    (t) =>
      normalizeVietnamese(t.name).includes(normalized) ||
      normalized.includes(normalizeVietnamese(t.name))
  );
  return partial ? partial.id : topics[0]?.id ?? 'general';
}

export function parseBriefingResponse(params: {
  rawText: string;
  groundingChunks?: GroundingChunkLike[];
  topics: TrackedTopic[];
  editionNumber: number;
  generationMode: 'auto' | 'manual';
  now?: Date;
}): DailyBriefing {
  const { rawText, groundingChunks, topics, editionNumber, generationMode } = params;
  const now = params.now ?? new Date();
  const dateKey = getDateKey(now);
  const dateDisplay = formatVietnameseDate(now);
  const groundingSources = extractGroundingSources(groundingChunks);

  const jsonCandidate = extractJsonBlock(rawText);
  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonCandidate) as Record<string, unknown>;
  } catch (error) {
    throw new Error(
      `Không thể phân tích cấu trúc báo cáo từ phản hồi tổng hợp: ${
        error instanceof Error ? error.message : 'Định dạng JSON không hợp lệ'
      }`
    );
  }

  const normalizeItem = (raw: unknown, idx: number): BriefingItem => {
    const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
    const topicName = String(obj.topicName || topics[0]?.name || 'Tổng hợp').trim();
    const rawUrl = typeof obj.sourceUrl === 'string' && obj.sourceUrl.startsWith('http')
      ? obj.sourceUrl.trim()
      : groundingSources[idx % Math.max(1, groundingSources.length)]?.url;
    const rawSourceName = String(
      obj.sourceName ||
        groundingSources[idx % Math.max(1, groundingSources.length)]?.domain ||
        'Tổng hợp web'
    ).trim();

    return {
      id: `item-${dateKey}-${idx + 1}-${Math.random().toString(36).slice(2, 6)}`,
      topicId: matchTopicId(topicName, topics),
      topicName,
      headline: String(obj.headline || 'Cập nhật đáng chú ý trong ngày').trim(),
      summary: String(obj.summary || '').trim(),
      whyItMatters: String(obj.whyItMatters || '').trim(),
      keyMetric: obj.keyMetric ? String(obj.keyMetric).trim() : undefined,
      sourceName: rawSourceName,
      sourceUrl: rawUrl,
      publishedLabel: String(obj.publishedLabel || 'Hôm nay').trim(),
    };
  };

  const rawOverview = Array.isArray(parsed.executiveOverview)
    ? parsed.executiveOverview.map((line) => String(line).trim()).filter(Boolean)
    : [];

  const rawItems = Array.isArray(parsed.items)
    ? parsed.items.map((item, idx) => normalizeItem(item, idx + 1))
    : [];

  const leadStory = parsed.leadStory
    ? normalizeItem(parsed.leadStory, 0)
    : rawItems[0] ?? normalizeItem({}, 0);

  const secondaryItems = parsed.leadStory ? rawItems : rawItems.slice(1);

  const rawSignals: WatchSignal[] = Array.isArray(parsed.watchSignals)
    ? parsed.watchSignals
        .map((sig) => {
          const obj = (sig && typeof sig === 'object' ? sig : {}) as Record<string, unknown>;
          return {
            label: String(obj.label || '').trim(),
            value: String(obj.value || '').trim(),
            note: String(obj.note || '').trim(),
          };
        })
        .filter((s) => s.label.length > 0 && s.value.length > 0)
    : [];

  // Merge grounding sources with any explicit URLs mentioned in stories
  const sourceMap = new Map<string, BriefingSource>();
  for (const src of groundingSources) {
    sourceMap.set(src.url, src);
  }
  for (const item of [leadStory, ...secondaryItems]) {
    if (item.sourceUrl && !sourceMap.has(item.sourceUrl)) {
      sourceMap.set(item.sourceUrl, {
        id: `src-${sourceMap.size + 1}`,
        title: item.sourceName || extractDomain(item.sourceUrl),
        url: item.sourceUrl,
        domain: extractDomain(item.sourceUrl),
      });
    }
  }

  const allItems = [leadStory, ...secondaryItems];
  const wordCount = allItems.reduce(
    (acc, item) =>
      acc +
      item.headline.split(/\s+/).length +
      item.summary.split(/\s+/).length +
      item.whyItMatters.split(/\s+/).length,
    rawOverview.join(' ').split(/\s+/).length
  );
  const readMinutes = Math.max(2, Math.min(12, Math.round(wordCount / 170)));

  return {
    id: `briefing-${dateKey}-${now.getTime()}`,
    editionNumber,
    dateKey,
    dateDisplay,
    generatedAt: now.toISOString(),
    generationMode,
    readMinutes,
    title: String(parsed.title || `Bản tin tổng hợp ngày ${dateDisplay}`).trim(),
    subtitle: String(
      parsed.subtitle || 'Tóm tắt súc tích các diễn biến trọng tâm theo danh mục theo dõi cá nhân'
    ).trim(),
    executiveOverview:
      rawOverview.length > 0
        ? rawOverview
        : [leadStory.summary || 'Các chủ đề ưu tiên đã được cập nhật trong số phát hành hôm nay.'],
    leadStory,
    items: secondaryItems,
    watchSignals: rawSignals,
    sources: Array.from(sourceMap.values()),
    topicsCovered: Array.from(new Set(allItems.map((i) => i.topicName))),
  };
}

export function filterBriefingItems(
  briefing: DailyBriefing,
  selectedTopicName: string | 'all'
): { leadMatches: boolean; items: BriefingItem[] } {
  if (selectedTopicName === 'all') {
    return { leadMatches: true, items: briefing.items };
  }
  const target = normalizeVietnamese(selectedTopicName);
  const leadMatches = normalizeVietnamese(briefing.leadStory.topicName) === target;
  const items = briefing.items.filter(
    (item) => normalizeVietnamese(item.topicName) === target
  );
  return { leadMatches, items };
}

export function searchBriefings(
  briefings: DailyBriefing[],
  query: string
): DailyBriefing[] {
  const cleanQuery = normalizeVietnamese(query);
  if (!cleanQuery) return briefings;

  return briefings.filter((briefing) => {
    const haystack = normalizeVietnamese(
      [
        briefing.title,
        briefing.subtitle,
        briefing.dateDisplay,
        ...briefing.executiveOverview,
        briefing.leadStory.headline,
        briefing.leadStory.summary,
        briefing.leadStory.topicName,
        ...briefing.items.flatMap((i) => [i.headline, i.summary, i.whyItMatters, i.topicName]),
      ].join(' ')
    );
    return haystack.includes(cleanQuery);
  });
}

export function formatBriefingAsMarkdown(briefing: DailyBriefing): string {
  const lines: string[] = [];
  lines.push(`# ${briefing.title}`);
  lines.push(
    `Số phát hành #${briefing.editionNumber} · ${briefing.dateDisplay} · Thời gian đọc: ${briefing.readMinutes} phút`
  );
  lines.push('');
  lines.push('## Tóm tắt điều hành');
  briefing.executiveOverview.forEach((point, i) => {
    lines.push(`${i + 1}. ${point}`);
  });
  lines.push('');
  lines.push('## Tiêu điểm chính');
  lines.push(`### ${briefing.leadStory.headline}`);
  lines.push(`Chủ đề: ${briefing.leadStory.topicName} · Nguồn: ${briefing.leadStory.sourceName}`);
  lines.push('');
  lines.push(briefing.leadStory.summary);
  if (briefing.leadStory.whyItMatters) {
    lines.push(`- **Ý nghĩa & tác động:** ${briefing.leadStory.whyItMatters}`);
  }
  lines.push('');
  lines.push('## Chi tiết theo chủ đề');
  briefing.items.forEach((item, index) => {
    lines.push(`### ${String(index + 1).padStart(2, '0')}. ${item.headline}`);
    lines.push(`Chủ đề: ${item.topicName} · Nguồn: ${item.sourceName}`);
    lines.push(item.summary);
    if (item.whyItMatters) {
      lines.push(`- **Vì sao quan trọng:** ${item.whyItMatters}`);
    }
    if (item.keyMetric) {
      lines.push(`- **Con số đáng chú ý:** ${item.keyMetric}`);
    }
    lines.push('');
  });

  if (briefing.watchSignals.length > 0) {
    lines.push('## Chỉ báo cần theo dõi');
    briefing.watchSignals.forEach((signal) => {
      lines.push(`- **${signal.label}:** ${signal.value} (${signal.note})`);
    });
    lines.push('');
  }

  if (briefing.sources.length > 0) {
    lines.push('## Nguồn tham khảo');
    briefing.sources.forEach((source, i) => {
      lines.push(`[${i + 1}] ${source.title} — ${source.url}`);
    });
  }

  return lines.join('\n');
}
