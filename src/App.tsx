import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import type {
  BriefingItem,
  BriefingSettings,
  BriefingStoreState,
  TopicPriority,
} from './types/briefing';
import { getDateKey } from './utils/briefingLogic';
import { TopBar, type AppView } from './components/TopBar';
import { BriefingView } from './components/BriefingView';
import { TopicsView } from './components/TopicsView';
import { ArchiveView } from './components/ArchiveView';
import { ScheduleView } from './components/ScheduleView';

export default function App() {
  const [state, setState] = useState<BriefingStoreState | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState<AppView>('today');
  const [archiveInitialTab, setArchiveInitialTab] = useState<'editions' | 'bookmarks'>('editions');
  const [selectedBriefingId, setSelectedBriefingId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const autoCheckedRef = useRef(false);

  const fetchState = useCallback(async () => {
    try {
      const res = await fetch('/api/state');
      if (!res.ok) throw new Error('Không thể tải dữ liệu báo cáo.');
      const data = (await res.json()) as BriefingStoreState;
      setState(data);
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Không thể kết nối đến máy chủ Bản Tin Riêng.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchState();
  }, [fetchState]);

  const handleGenerateBriefing = useCallback(async (mode: 'manual' | 'auto' = 'manual') => {
    setIsGenerating(true);
    setErrorBanner(null);
    try {
      const res = await fetch('/api/briefings/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
      const payload = (await res.json()) as {
        briefing?: BriefingStoreState['briefings'][number];
        briefings?: BriefingStoreState['briefings'];
        error?: string;
      };
      if (!res.ok || !payload.briefings) {
        throw new Error(payload.error || 'Không thể tổng hợp bản tin mới lúc này.');
      }
      setState((prev) =>
        prev
          ? {
              ...prev,
              briefings: payload.briefings!,
              lastAutoRunDate:
                mode === 'auto' ? getDateKey(new Date()) : prev.lastAutoRunDate,
            }
          : prev
      );
      setSelectedBriefingId(null);
      setActiveView('today');
    } catch (err) {
      setErrorBanner(
        err instanceof Error ? err.message : 'Đã có lỗi xảy ra khi tổng hợp bản tin.'
      );
    } finally {
      setIsGenerating(false);
    }
  }, []);

  // Optional auto-run on open when user enabled `autoRunOnOpen` and today has no live report yet
  useEffect(() => {
    if (!state || autoCheckedRef.current) return;
    autoCheckedRef.current = true;

    if (state.settings.autoRunOnOpen) {
      const todayKey = getDateKey(new Date());
      const hasLiveToday = state.briefings.some(
        (b) => b.dateKey === todayKey && b.generationMode !== 'sample'
      );
      if (!hasLiveToday) {
        void handleGenerateBriefing('auto');
      }
    }
  }, [state, handleGenerateBriefing]);

  const activeBriefing = useMemo(() => {
    if (!state || state.briefings.length === 0) return null;
    if (selectedBriefingId) {
      return state.briefings.find((b) => b.id === selectedBriefingId) ?? state.briefings[0];
    }
    return state.briefings[0];
  }, [state, selectedBriefingId]);

  const isLatestBriefing = Boolean(
    state && activeBriefing && state.briefings[0]?.id === activeBriefing.id
  );

  const handleAddTopic = async (input: {
    name: string;
    keywords: string;
    priority: TopicPriority;
  }) => {
    const res = await fetch('/api/topics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    const data = (await res.json()) as { topics?: BriefingStoreState['topics']; error?: string };
    if (!res.ok || !data.topics) {
      throw new Error(data.error || 'Không thể thêm chủ đề.');
    }
    setState((prev) => (prev ? { ...prev, topics: data.topics! } : prev));
  };

  const handleToggleTopic = async (id: string, active: boolean) => {
    const res = await fetch(`/api/topics/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ active }),
    });
    const data = (await res.json()) as { topics?: BriefingStoreState['topics']; error?: string };
    if (!res.ok || !data.topics) {
      setErrorBanner(data.error || 'Không thể cập nhật trạng thái chủ đề.');
      return;
    }
    setState((prev) => (prev ? { ...prev, topics: data.topics! } : prev));
  };

  const handleChangePriority = async (id: string, priority: TopicPriority) => {
    const res = await fetch(`/api/topics/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ priority }),
    });
    const data = (await res.json()) as { topics?: BriefingStoreState['topics']; error?: string };
    if (!res.ok || !data.topics) {
      setErrorBanner(data.error || 'Không thể cập nhật mức ưu tiên.');
      return;
    }
    setState((prev) => (prev ? { ...prev, topics: data.topics! } : prev));
  };

  const handleDeleteTopic = async (id: string) => {
    const res = await fetch(`/api/topics/${id}`, { method: 'DELETE' });
    const data = (await res.json()) as { topics?: BriefingStoreState['topics']; error?: string };
    if (!res.ok || !data.topics) {
      setErrorBanner(data.error || 'Không thể xóa chủ đề.');
      return;
    }
    setState((prev) => (prev ? { ...prev, topics: data.topics! } : prev));
  };

  const handleSaveSettings = async (patch: Partial<BriefingSettings>) => {
    const res = await fetch('/api/settings', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const data = (await res.json()) as { settings?: BriefingSettings; error?: string };
    if (!res.ok || !data.settings) {
      throw new Error(data.error || 'Không thể lưu cấu hình.');
    }
    setState((prev) => (prev ? { ...prev, settings: data.settings! } : prev));
  };

  const handleToggleBookmark = async (
    item: BriefingItem,
    briefingId?: string,
    briefingDate?: string
  ) => {
    const targetBriefingId = briefingId ?? activeBriefing?.id;
    const targetDate = briefingDate ?? activeBriefing?.dateDisplay ?? '';
    if (!targetBriefingId) return;

    const res = await fetch('/api/bookmarks/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        briefingId: targetBriefingId,
        briefingDate: targetDate,
        item,
      }),
    });
    const data = (await res.json()) as {
      bookmarks?: BriefingStoreState['bookmarks'];
      error?: string;
    };
    if (!res.ok || !data.bookmarks) {
      setErrorBanner(data.error || 'Không thể cập nhật danh sách tin đã lưu.');
      return;
    }
    setState((prev) => (prev ? { ...prev, bookmarks: data.bookmarks! } : prev));
  };

  const handleRequestDeepDive = async (briefingId: string, itemId: string) => {
    const res = await fetch(`/api/briefings/${briefingId}/items/${itemId}/deep-dive`, {
      method: 'POST',
    });
    const data = (await res.json()) as {
      briefing?: BriefingStoreState['briefings'][number];
      error?: string;
    };
    if (!res.ok || !data.briefing) {
      throw new Error(data.error || 'Không thể tạo phân tích sâu lúc này.');
    }
    setState((prev) =>
      prev
        ? {
            ...prev,
            briefings: prev.briefings.map((b) =>
              b.id === data.briefing!.id ? data.briefing! : b
            ),
          }
        : prev
    );
  };

  const handleNavigate = (view: AppView) => {
    setActiveView(view);
    if (view === 'archive') {
      setArchiveInitialTab('editions');
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#111315]">
      <TopBar
        activeView={activeView}
        onNavigate={handleNavigate}
        onGenerateNow={() => void handleGenerateBriefing('manual')}
        isGenerating={isGenerating}
      />

      {errorBanner && (
        <div
          role="alert"
          className="print-hidden border-b border-[#FECACA] bg-[#FEF2F2] px-5 py-3 text-sm text-[#991B1B]"
        >
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 sm:px-3 lg:px-5">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setErrorBanner(null)}
              aria-label="Đóng thông báo lỗi"
              className="rounded-sm p-1 hover:bg-[#FEE2E2]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <main>
        {loading ? (
          <div className="mx-auto max-w-[1200px] px-5 py-20 text-center text-sm text-[#5C636E]">
            Đang mở bản báo cáo hôm nay...
          </div>
        ) : !state ? (
          <div className="mx-auto max-w-[1200px] px-5 py-20 text-center">
            <p className="text-sm text-[#5C636E]">Không tải được dữ liệu báo cáo.</p>
            <button
              type="button"
              onClick={() => void fetchState()}
              className="mt-4 h-10 rounded-sm bg-[#1D3E78] px-5 text-sm font-medium text-white"
            >
              Thử tải lại
            </button>
          </div>
        ) : activeView === 'today' && activeBriefing ? (
          <BriefingView
            briefing={activeBriefing}
            isLatest={isLatestBriefing}
            settings={state.settings}
            bookmarks={state.bookmarks}
            isGenerating={isGenerating}
            onReturnToLatest={() => setSelectedBriefingId(null)}
            onToggleBookmark={(item) => void handleToggleBookmark(item)}
            onRequestDeepDive={handleRequestDeepDive}
            onOpenArchiveBookmarks={() => {
              setArchiveInitialTab('bookmarks');
              setActiveView('archive');
            }}
            onOpenTopics={() => setActiveView('topics')}
          />
        ) : activeView === 'topics' ? (
          <TopicsView
            topics={state.topics}
            onAddTopic={handleAddTopic}
            onToggleTopic={handleToggleTopic}
            onChangePriority={handleChangePriority}
            onDeleteTopic={handleDeleteTopic}
          />
        ) : activeView === 'archive' ? (
          <ArchiveView
            briefings={state.briefings}
            bookmarks={state.bookmarks}
            initialTab={archiveInitialTab}
            onOpenBriefing={(id) => {
              setSelectedBriefingId(id);
              setActiveView('today');
              window.scrollTo({ top: 0, behavior: 'instant' });
            }}
            onRemoveBookmark={(item, bId, bDate) =>
              void handleToggleBookmark(item, bId, bDate)
            }
          />
        ) : (
          <ScheduleView
            settings={state.settings}
            lastAutoRunDate={state.lastAutoRunDate}
            onSaveSettings={handleSaveSettings}
          />
        )}
      </main>

      <footer className="print-hidden mt-16 border-t border-[#E2E5E9] bg-white">
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-3 px-5 py-7 text-xs text-[#5C636E] sm:flex-row sm:items-center sm:px-8 lg:px-10">
          <p>Bản Tin Riêng — Ấn phẩm tổng hợp tin tức cá nhân hằng ngày</p>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => handleNavigate('topics')}
              className="hover:text-[#111315] hover:underline"
            >
              Quản lý chủ đề
            </button>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => handleNavigate('schedule')}
              className="hover:text-[#111315] hover:underline"
            >
              Lịch tự động ({state?.settings.autoRunTime ?? '07:00'})
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
