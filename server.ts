import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  addTopic,
  deleteTopic,
  getNextEditionNumber,
  loadStore,
  prependBriefing,
  saveDeepDiveToItem,
  toggleBookmark,
  updateSettings,
  updateTopic,
} from './src/server/store.ts';
import { generateLiveBriefing, generateStoryDeepDive } from './src/server/geminiBriefing.ts';
import {
  getDateKey,
  isQuotaOrRateLimitError,
  shouldTriggerAutoBriefing,
} from './src/utils/briefingLogic.ts';

const PORT = 3000;
let isGeneratingAuto = false;
let autoPausedDateKey: string | null = null;
let autoCooldownUntilMs: number | null = null;

function formatApiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 403,
      message:
        'Khóa API Gemini không hợp lệ hoặc bị từ chối quyền truy cập. Vui lòng kiểm tra lại trong mục Settings > Secrets.',
    };
  }
  if (isQuotaOrRateLimitError(error)) {
    return {
      status: 429,
      message:
        'Khóa Gemini API hiện đã chạm giới hạn hạn mức yêu cầu (429). Bạn có thể chờ hạn mức đặt lại hoặc chuyển sang khóa API có bật thanh toán trong mục Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: raw || 'Đã xảy ra lỗi khi tổng hợp báo cáo. Vui lòng thử lại.',
  };
}

async function checkAndRunScheduledBriefing(): Promise<void> {
  if (isGeneratingAuto) return;
  const now = new Date();
  const state = loadStore();
  const shouldRun = shouldTriggerAutoBriefing({
    settings: state.settings,
    existingBriefings: state.briefings,
    now,
    lastAutoRunDate: state.lastAutoRunDate,
    pausedDateKey: autoPausedDateKey,
    cooldownUntilMs: autoCooldownUntilMs,
  });

  if (!shouldRun) return;
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'MY_GEMINI_API_KEY') {
    return;
  }

  isGeneratingAuto = true;
  try {
    const editionNumber = getNextEditionNumber();
    const briefing = await generateLiveBriefing({
      topics: state.topics,
      settings: state.settings,
      editionNumber,
      generationMode: 'auto',
      now,
    });
    prependBriefing(briefing);
    autoPausedDateKey = null;
    autoCooldownUntilMs = null;
    console.log(`[scheduler] Auto-generated daily briefing #${briefing.editionNumber}`);
  } catch (err) {
    if (isQuotaOrRateLimitError(err)) {
      autoPausedDateKey = getDateKey(now);
      console.warn(
        `[scheduler] Paused automatic briefing for ${autoPausedDateKey} due to Gemini API quota limit (429).`
      );
    } else {
      autoCooldownUntilMs = Date.now() + 30 * 60_000;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[scheduler] Deferred automatic briefing for 30m: ${msg}`);
    }
  } finally {
    isGeneratingAuto = false;
  }
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Load initial store
  loadStore();

  // State bootstrap
  app.get('/api/state', (_req, res) => {
    const state = loadStore();
    res.json(state);
  });

  // Topics CRUD
  app.post('/api/topics', (req, res) => {
    const { name, keywords = '', priority = 'medium' } = req.body ?? {};
    if (typeof name !== 'string' || name.trim().length < 2) {
      res.status(400).json({ error: 'Vui lòng nhập tên chủ đề tối thiểu 2 ký tự.' });
      return;
    }
    const state = loadStore();
    const duplicate = state.topics.some(
      (t) => t.name.toLowerCase() === name.trim().toLowerCase()
    );
    if (duplicate) {
      res.status(409).json({ error: 'Chủ đề này đã có trong danh sách theo dõi của bạn.' });
      return;
    }
    const validPriority =
      priority === 'high' || priority === 'medium' || priority === 'watch'
        ? priority
        : 'medium';
    const created = addTopic({
      name,
      keywords: typeof keywords === 'string' ? keywords : '',
      priority: validPriority,
    });
    res.status(201).json({ topic: created, topics: loadStore().topics });
  });

  app.patch('/api/topics/:id', (req, res) => {
    const { id } = req.params;
    const { name, keywords, priority, active } = req.body ?? {};
    const patch: Record<string, unknown> = {};
    if (typeof name === 'string' && name.trim().length >= 2) patch.name = name;
    if (typeof keywords === 'string') patch.keywords = keywords;
    if (priority === 'high' || priority === 'medium' || priority === 'watch') {
      patch.priority = priority;
    }
    if (typeof active === 'boolean') patch.active = active;

    const updated = updateTopic(id, patch);
    if (!updated) {
      res.status(404).json({ error: 'Không tìm thấy chủ đề cần cập nhật.' });
      return;
    }
    res.json({ topic: updated, topics: loadStore().topics });
  });

  app.delete('/api/topics/:id', (req, res) => {
    const removed = deleteTopic(req.params.id);
    if (!removed) {
      res.status(404).json({ error: 'Không tìm thấy chủ đề để xóa.' });
      return;
    }
    res.json({ deleted: true, topics: loadStore().topics });
  });

  // Settings
  app.patch('/api/settings', (req, res) => {
    const body = req.body ?? {};
    const patch: Record<string, unknown> = {};
    if (typeof body.autoRunEnabled === 'boolean') patch.autoRunEnabled = body.autoRunEnabled;
    if (typeof body.autoRunOnOpen === 'boolean') patch.autoRunOnOpen = body.autoRunOnOpen;
    if (typeof body.autoRunTime === 'string' && /^\d{2}:\d{2}$/.test(body.autoRunTime)) {
      patch.autoRunTime = body.autoRunTime;
    }
    if (body.length === 'short' || body.length === 'standard' || body.length === 'deep') {
      patch.length = body.length;
    }
    if (body.tone === 'executive' || body.tone === 'analytical' || body.tone === 'bullet') {
      patch.tone = body.tone;
    }
    if (body.languageStyle === 'vi' || body.languageStyle === 'vi_en_terms') {
      patch.languageStyle = body.languageStyle;
    }
    if (typeof body.readerName === 'string' && body.readerName.trim().length > 0) {
      patch.readerName = body.readerName.trim().slice(0, 60);
    }
    const updated = updateSettings(patch);
    res.json({ settings: updated });
  });

  // Generate Live Daily Briefing via Gemini + Google Search
  app.post('/api/briefings/generate', async (req, res) => {
    try {
      const state = loadStore();
      const mode = req.body?.mode === 'auto' ? 'auto' : 'manual';
      const editionNumber = getNextEditionNumber();
      const briefing = await generateLiveBriefing({
        topics: state.topics,
        settings: state.settings,
        editionNumber,
        generationMode: mode,
      });
      prependBriefing(briefing);
      autoPausedDateKey = null;
      autoCooldownUntilMs = null;
      res.status(201).json({ briefing, briefings: loadStore().briefings });
    } catch (error) {
      const { status, message } = formatApiError(error);
      res.status(status).json({ error: message });
    }
  });

  // Deep-dive on a single story
  app.post('/api/briefings/:briefingId/items/:itemId/deep-dive', async (req, res) => {
    try {
      const { briefingId, itemId } = req.params;
      const state = loadStore();
      const briefing = state.briefings.find((b) => b.id === briefingId);
      if (!briefing) {
        res.status(404).json({ error: 'Không tìm thấy số báo cáo tương ứng.' });
        return;
      }
      const targetItem =
        briefing.leadStory.id === itemId
          ? briefing.leadStory
          : briefing.items.find((i) => i.id === itemId);

      if (!targetItem) {
        res.status(404).json({ error: 'Không tìm thấy tin cần phân tích sâu.' });
        return;
      }

      const deepDive = await generateStoryDeepDive(targetItem);
      const updatedBriefing = saveDeepDiveToItem(briefingId, itemId, deepDive);
      res.json({ deepDive, briefing: updatedBriefing });
    } catch (error) {
      const { status, message } = formatApiError(error);
      res.status(status).json({ error: message });
    }
  });

  // Bookmarks toggle
  app.post('/api/bookmarks/toggle', (req, res) => {
    const { briefingId, briefingDate, item } = req.body ?? {};
    if (!briefingId || !item?.id) {
      res.status(400).json({ error: 'Thiếu thông tin bài viết cần lưu.' });
      return;
    }
    const result = toggleBookmark({
      briefingId: String(briefingId),
      briefingDate: String(briefingDate || ''),
      item,
    });
    res.json(result);
  });

  // Mount Vite middleware in dev, or serve dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[server] Bản Tin Riêng running on http://0.0.0.0:${PORT}`);
  });

  // Check auto-schedule every 5 minutes without hammering API quota
  setInterval(() => {
    void checkAndRunScheduledBriefing();
  }, 5 * 60_000);
}

void startServer();
