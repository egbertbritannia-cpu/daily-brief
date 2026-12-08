import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import type {
  BriefingItem,
  BriefingSettings,
  DailyBriefing,
  TrackedTopic,
} from '../types/briefing.ts';
import {
  formatVietnameseDate,
  parseBriefingResponse,
  type GroundingChunkLike,
} from '../utils/briefingLogic.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'Chưa phát hiện khóa GEMINI_API_KEY trên máy chủ. Vui lòng kiểm tra cấu hình trong mục Settings > Secrets để tổng hợp tin thời sự trực tiếp.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function describeLength(length: BriefingSettings['length']): string {
  if (length === 'short') {
    return 'Siêu gọn (3 phút đọc): 1 tiêu điểm chính + 3 tin phụ ngắn gọn, mỗi tóm tắt tối đa 2 câu.';
  }
  if (length === 'deep') {
    return 'Chuyên sâu (8 phút đọc): 1 tiêu điểm chính + 6 tin phụ chi tiết, nêu rõ số liệu và bối cảnh.';
  }
  return 'Tiêu chuẩn (5 phút đọc): 1 tiêu điểm chính + 4 đến 5 tin phụ súc tích, cân bằng giữa sự kiện và tác động.';
}

function describeTone(tone: BriefingSettings['tone']): string {
  if (tone === 'analytical') {
    return 'Phong cách phân tích chuyên sâu: chỉ rõ nguyên nhân, xu hướng dữ liệu và hệ quả dài hạn.';
  }
  if (tone === 'bullet') {
    return 'Phong cách điểm tin cực nhanh: đi thẳng vào sự kiện cốt lõi, loại bỏ hoàn toàn câu mở đầu thừa thãi.';
  }
  return 'Phong cách báo cáo điều hành (Executive Briefing): trang trọng, khách quan, ngắn gọn như bản tin sáng gửi lãnh đạo.';
}

async function generateWithSearchFallback(params: {
  ai: GoogleGenAI;
  prompt: string;
  systemInstruction: string;
}) {
  const { ai, prompt, systemInstruction } = params;
  try {
    return await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      },
    });
  } catch (primaryErr) {
    const msg = primaryErr instanceof Error ? primaryErr.message : String(primaryErr);
    const isQuota =
      msg.includes('RESOURCE_EXHAUSTED') ||
      msg.includes('429') ||
      msg.toLowerCase().includes('quota');
    if (!isQuota) {
      throw primaryErr;
    }

    // Brief backoff before falling back to flash-lite model with higher free-tier headroom
    await new Promise((resolve) => setTimeout(resolve, 1200));
    return await ai.models.generateContent({
      model: 'gemini-3.1-flash-lite',
      contents: prompt,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
      },
    });
  }
}

export async function generateLiveBriefing(params: {
  topics: TrackedTopic[];
  settings: BriefingSettings;
  editionNumber: number;
  generationMode: 'auto' | 'manual';
  now?: Date;
}): Promise<DailyBriefing> {
  const { topics, settings, editionNumber, generationMode } = params;
  const activeTopics = topics.filter((t) => t.active);
  if (activeTopics.length === 0) {
    throw new Error('Bạn cần bật ít nhất một chủ đề theo dõi trước khi tổng hợp báo cáo.');
  }

  const ai = getGeminiClient();
  const now = params.now ?? new Date();
  const dateDisplay = formatVietnameseDate(now);

  const topicListText = activeTopics
    .map(
      (t, idx) =>
        `${idx + 1}. "${t.name}" (Mức ưu tiên: ${
          t.priority === 'high' ? 'Cao' : t.priority === 'medium' ? 'Trung bình' : 'Theo dõi'
        }${t.keywords ? ` — Từ khóa trọng tâm: ${t.keywords}` : ''})`
    )
    .join('\n');

  const languageNote =
    settings.languageStyle === 'vi_en_terms'
      ? 'Viết hoàn toàn bằng tiếng Việt tự nhiên, giữ nguyên thuật ngữ chuyên ngành tiếng Anh phổ biến trong ngoặc hoặc trực tiếp khi cần thiết.'
      : 'Viết hoàn toàn bằng tiếng Việt chuẩn mực, súc tích, rõ ràng.';

  const prompt = `Hôm nay là ${dateDisplay}. Hãy sử dụng công cụ tìm kiếm Google Search để tìm các tin tức, sự kiện mới nhất trong 24 đến 48 giờ qua liên quan đến các chủ đề cá nhân sau đây:

${topicListText}

Yêu cầu định dạng báo cáo:
- Độ dài: ${describeLength(settings.length)}
- Giọng văn: ${describeTone(settings.tone)}
- Ngôn ngữ: ${languageNote}
- Mỗi tin phải dựa trên sự kiện có thật vừa tìm được, nêu rõ con số cụ thể nếu có, không bịa đặt số liệu.
- Trả về DUY NHẤT một khối JSON hợp lệ (không thêm lời bình luận trước hoặc sau JSON) theo đúng cấu trúc sau:
{
  "title": "Tiêu đề tổng hợp súc tích cho toàn bộ bản báo cáo hôm nay (12-18 từ)",
  "subtitle": "Một câu dẫn ngắn tóm gọn bức tranh chính trong ngày",
  "executiveOverview": [
    "Điểm nhấn điều hành 1 (1-2 câu súc tích)",
    "Điểm nhấn điều hành 2 (1-2 câu súc tích)",
    "Điểm nhấn điều hành 3 (1-2 câu súc tích)"
  ],
  "leadStory": {
    "topicName": "Tên chính xác một trong các chủ đề ở danh sách trên",
    "headline": "Tiêu đề tin tiêu điểm rõ ràng, không giật gân",
    "summary": "Tóm tắt diễn biến cốt lõi trong 2-3 câu ngắn gọn.",
    "whyItMatters": "1-2 câu giải thích vì sao tin này quan trọng hoặc cần lưu tâm.",
    "keyMetric": "Một con số nổi bật ngắn (ví dụ: '+12% doanh thu' hoặc để chuỗi rỗng nếu không có)",
    "sourceName": "Tên tòa soạn / nguồn tin",
    "sourceUrl": "URL bài viết gốc nếu có",
    "publishedLabel": "Ví dụ: 'Hôm nay' hoặc '6 giờ trước'"
  },
  "items": [
    {
      "topicName": "Tên chính xác chủ đề từ danh sách trên",
      "headline": "Tiêu đề ngắn gọn",
      "summary": "Tóm tắt súc tích 2-3 câu.",
      "whyItMatters": "1-2 câu nhận định tác động thực tế.",
      "keyMetric": "Con số đáng chú ý nếu có",
      "sourceName": "Tên nguồn tin",
      "sourceUrl": "URL bài gốc nếu có",
      "publishedLabel": "Thời gian xuất bản ngắn gọn"
    }
  ],
  "watchSignals": [
    {
      "label": "Tên chỉ báo hoặc sự kiện sắp tới",
      "value": "Trạng thái hoặc mốc ngắn gọn",
      "note": "Ghi chú 1 câu cần theo dõi"
    }
  ]
}`;

  const response = await generateWithSearchFallback({
    ai,
    prompt,
    systemInstruction:
      'Bạn là biên tập viên cao cấp chuyên tổng hợp bản tin báo cáo điều hành hằng ngày cho một độc giả cá nhân. Luôn dùng Google Search để tra cứu thông tin thời sự mới nhất và xuất kết quả chuẩn JSON.',
  });

  const rawText = response.text;
  if (!rawText || rawText.trim().length === 0) {
    throw new Error('Mô hình không trả về nội dung báo cáo. Vui lòng thử tổng hợp lại.');
  }

  const groundingChunks = response.candidates?.[0]?.groundingMetadata
    ?.groundingChunks as GroundingChunkLike[] | undefined;

  return parseBriefingResponse({
    rawText,
    groundingChunks,
    topics: activeTopics,
    editionNumber,
    generationMode,
    now,
  });
}

export async function generateStoryDeepDive(
  item: BriefingItem
): Promise<NonNullable<BriefingItem['deepDive']>> {
  const ai = getGeminiClient();

  const prompt = `Hãy tra cứu nhanh thông tin mới nhất và lập phân tích rút gọn dạng báo cáo điều hành cho tin tức sau:
- Chủ đề: ${item.topicName}
- Tiêu đề: ${item.headline}
- Tóm tắt hiện tại: ${item.summary}

Trả về DUY NHẤT một khối JSON hợp lệ gồm 3 trường ngắn gọn bằng tiếng Việt (mỗi trường 2-3 câu súc tích):
{
  "context": "Bối cảnh dẫn tới diễn biến này",
  "impact": "Tác động trực tiếp và gián tiếp đáng chú ý",
  "watchNext": "Dấu hiệu hoặc mốc thời gian tiếp theo nên theo dõi"
}`;

  const response = await generateWithSearchFallback({
    ai,
    prompt,
    systemInstruction:
      'Bạn là nhà phân tích báo cáo ngắn gọn. Trả về đúng JSON hợp lệ, súc tích, không lan man.',
  });

  const text = (response.text ?? '').trim();
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced?.[1]?.trim() ?? text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1);
  const parsed = JSON.parse(candidate) as Record<string, unknown>;

  return {
    context: String(parsed.context || '').trim(),
    impact: String(parsed.impact || '').trim(),
    watchNext: String(parsed.watchNext || '').trim(),
    generatedAt: new Date().toISOString(),
  };
}
