import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSearch,
  Loader2,
  Printer,
} from 'lucide-react';
import type {
  BookmarkedStory,
  BriefingItem,
  BriefingSettings,
  DailyBriefing,
} from '../types/briefing';
import {
  filterBriefingItems,
  formatBriefingAsMarkdown,
} from '../utils/briefingLogic';
import { EditorialImage } from './EditorialImage';

const HERO_IMAGE_PATH =
  '/src/assets/images/editorial_morning_briefing_1796573706914.jpg';

interface BriefingViewProps {
  briefing: DailyBriefing;
  isLatest: boolean;
  settings: BriefingSettings;
  bookmarks: BookmarkedStory[];
  isGenerating: boolean;
  onReturnToLatest: () => void;
  onToggleBookmark: (item: BriefingItem) => void;
  onRequestDeepDive: (briefingId: string, itemId: string) => Promise<void>;
  onOpenArchiveBookmarks: () => void;
  onOpenTopics: () => void;
}

export function BriefingView({
  briefing,
  isLatest,
  settings,
  bookmarks,
  isGenerating,
  onReturnToLatest,
  onToggleBookmark,
  onRequestDeepDive,
  onOpenArchiveBookmarks,
  onOpenTopics,
}: BriefingViewProps) {
  const [selectedTopic, setSelectedTopic] = useState<string>('all');
  const [copied, setCopied] = useState(false);
  const [deepDiveLoadingId, setDeepDiveLoadingId] = useState<string | null>(null);
  const [deepDiveError, setDeepDiveError] = useState<{ itemId: string; message: string } | null>(
    null
  );

  useEffect(() => {
    setSelectedTopic('all');
    setDeepDiveError(null);
  }, [briefing.id]);

  const bookmarkedIds = useMemo(
    () => new Set(bookmarks.map((b) => b.item.id)),
    [bookmarks]
  );

  const topicTabs = useMemo(() => {
    const unique = Array.from(
      new Set([briefing.leadStory.topicName, ...briefing.items.map((i) => i.topicName)])
    );
    return unique;
  }, [briefing]);

  const { leadMatches, items: filteredItems } = useMemo(
    () => filterBriefingItems(briefing, selectedTopic),
    [briefing, selectedTopic]
  );

  const generationLabel =
    briefing.generationMode === 'auto'
      ? `Tự động lúc ${settings.autoRunTime}`
      : briefing.generationMode === 'manual'
      ? 'Tổng hợp trực tuyến'
      : 'Bản báo cáo mẫu khởi tạo';

  const handleCopyMarkdown = async () => {
    const md = formatBriefingAsMarkdown(briefing);
    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback for clipboard restriction
      const textarea = document.createElement('textarea');
      textarea.value = md;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleDownloadMarkdown = () => {
    const md = formatBriefingAsMarkdown(briefing);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ban-tin-rieng-${briefing.dateKey}-so-${briefing.editionNumber}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDeepDive = async (itemId: string) => {
    setDeepDiveLoadingId(itemId);
    setDeepDiveError(null);
    try {
      await onRequestDeepDive(briefing.id, itemId);
    } catch (err) {
      setDeepDiveError({
        itemId,
        message: err instanceof Error ? err.message : 'Không thể phân tích sâu lúc này.',
      });
    } finally {
      setDeepDiveLoadingId(null);
    }
  };

  const renderDeepDiveBlock = (item: BriefingItem) => {
    const hasError = deepDiveError?.itemId === item.id;
    if (!item.deepDive && !hasError) return null;

    return (
      <div className="mt-5 border-t border-b border-[#DCE1E8] bg-[#F4F6F9] px-5 py-4">
        {hasError ? (
          <p className="text-sm text-[#991B1B]">{deepDiveError.message}</p>
        ) : item.deepDive ? (
          <div className="space-y-3">
            <p className="font-mono text-xs font-medium text-[#1D3E78]">
              Phân tích bổ sung
            </p>
            <dl className="grid grid-cols-1 gap-3 text-sm leading-relaxed text-[#24292F] sm:grid-cols-3 sm:gap-6">
              <div>
                <dt className="font-semibold text-[#111315]">Bối cảnh</dt>
                <dd className="mt-1 text-[#3C424B]">{item.deepDive.context}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#111315]">Tác động</dt>
                <dd className="mt-1 text-[#3C424B]">{item.deepDive.impact}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#111315]">Điểm cần theo dõi</dt>
                <dd className="mt-1 text-[#3C424B]">{item.deepDive.watchNext}</dd>
              </div>
            </dl>
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <article className="mx-auto max-w-[1200px] px-5 py-8 sm:px-8 lg:px-10 lg:py-12">
      {!isLatest && (
        <div className="print-hidden mb-6 flex items-center justify-between border-b border-[#E2E5E9] pb-4">
          <button
            type="button"
            onClick={onReturnToLatest}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#1D3E78] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Quay lại báo cáo mới nhất hôm nay</span>
          </button>
          <span className="font-mono text-xs text-[#5C636E] tabular-nums">
            Đang xem số lưu trữ #{briefing.editionNumber}
          </span>
        </div>
      )}

      {/* Masthead Split (2-column balanced editorial header) */}
      <section aria-labelledby="briefing-title" className="border-b border-[#111315] pb-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-10">
          <div className="flex flex-col justify-between lg:col-span-7">
            <div>
              {/* Unboxed typographic metadata line (Zero-Pill Discipline) */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs text-[#5C636E] tabular-nums">
                <span className="font-medium text-[#1D3E78]">
                  Số {briefing.editionNumber}
                </span>
                <span aria-hidden="true">·</span>
                <span>{briefing.dateDisplay}</span>
                <span aria-hidden="true">·</span>
                <span>{briefing.readMinutes} phút đọc</span>
                <span aria-hidden="true">·</span>
                <span>{generationLabel}</span>
              </div>

              <h1
                id="briefing-title"
                className="mt-4 font-serif text-3xl font-semibold leading-[1.18] tracking-tight text-[#111315] text-balance sm:text-4xl lg:text-[2.65rem]"
              >
                {briefing.title}
              </h1>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4B525C] sm:text-[17px]">
                {briefing.subtitle}
              </p>
            </div>

            {/* Utility report actions */}
            <div className="print-hidden mt-7 flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleCopyMarkdown}
                className="inline-flex h-10 items-center gap-2 rounded-sm border border-[#D4D9E0] bg-white px-4 text-sm font-medium text-[#111315] whitespace-nowrap transition-colors hover:bg-[#F1F3F5] focus-visible:outline-2 focus-visible:outline-[#1D3E78]"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
                ) : (
                  <Copy className="h-4 w-4 text-[#5C636E]" aria-hidden="true" />
                )}
                <span>{copied ? 'Đã sao chép báo cáo' : 'Sao chép báo cáo'}</span>
              </button>

              <button
                type="button"
                onClick={handleDownloadMarkdown}
                className="inline-flex h-10 items-center gap-2 rounded-sm border border-[#D4D9E0] bg-white px-4 text-sm font-medium text-[#111315] whitespace-nowrap transition-colors hover:bg-[#F1F3F5] focus-visible:outline-2 focus-visible:outline-[#1D3E78]"
              >
                <Download className="h-4 w-4 text-[#5C636E]" aria-hidden="true" />
                <span>Tải tệp .md</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-10 items-center gap-2 rounded-sm border border-[#D4D9E0] bg-white px-4 text-sm font-medium text-[#111315] whitespace-nowrap transition-colors hover:bg-[#F1F3F5] focus-visible:outline-2 focus-visible:outline-[#1D3E78]"
              >
                <Printer className="h-4 w-4 text-[#5C636E]" aria-hidden="true" />
                <span>In báo cáo</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <EditorialImage
              src={HERO_IMAGE_PATH}
              alt="Bàn làm việc đọc báo cáo buổi sáng"
              caption={`Bản tin cá nhân dành cho ${settings.readerName} · Tổng hợp ${briefing.sources.length} nguồn tham chiếu`}
              className="h-full"
              aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[240px]"
            />
          </div>
        </div>
      </section>

      {/* Executive Summary 3-Point Strip */}
      <section aria-labelledby="exec-summary-heading" className="border-b border-[#E2E5E9] py-8">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2
            id="exec-summary-heading"
            className="font-serif text-xl font-semibold text-[#111315]"
          >
            Tóm tắt điều hành
          </h2>
          <p className="font-mono text-xs text-[#5C636E] tabular-nums">
            {briefing.executiveOverview.length} điểm nhấn cốt lõi ·{' '}
            {briefing.topicsCovered.length} chủ đề
          </p>
        </div>

        <ol className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-3 md:gap-8">
          {briefing.executiveOverview.map((point, index) => (
            <li
              key={index}
              className="border-t border-[#E2E5E9] pt-4 text-[15px] leading-relaxed text-[#24292F]"
            >
              <span className="mb-1.5 block font-mono text-xs font-medium text-[#1D3E78] tabular-nums">
                {String(index + 1).padStart(2, '0')}
              </span>
              <p>{point}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Interactive Topic Filter Bar (Functional Buttons) */}
      <div className="print-hidden flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E5E9] py-5">
        <div
          role="tablist"
          aria-label="Lọc tin theo chủ đề"
          className="flex flex-wrap items-center gap-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedTopic === 'all'}
            onClick={() => setSelectedTopic('all')}
            className={`h-9 rounded-sm px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
              selectedTopic === 'all'
                ? 'bg-[#111315] text-white'
                : 'bg-[#ECEFF3] text-[#3C424B] hover:bg-[#E2E6EC] hover:text-[#111315]'
            }`}
          >
            Tất cả chủ đề ({1 + briefing.items.length})
          </button>

          {topicTabs.map((topicName) => {
            const isSelected = selectedTopic === topicName;
            return (
              <button
                key={topicName}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedTopic(topicName)}
                className={`h-9 rounded-sm px-3.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  isSelected
                    ? 'bg-[#111315] text-white'
                    : 'bg-[#ECEFF3] text-[#3C424B] hover:bg-[#E2E6EC] hover:text-[#111315]'
                }`}
              >
                {topicName}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onOpenTopics}
          className="text-xs font-medium text-[#1D3E78] whitespace-nowrap hover:underline"
        >
          Tùy chỉnh chủ đề theo dõi
        </button>
      </div>

      {/* Live Generating Notice */}
      {isGenerating && (
        <div
          role="status"
          className="mt-6 flex items-center gap-3 border border-[#C7D3E6] bg-[#EEF3FA] px-5 py-4 text-sm text-[#1D3E78]"
        >
          <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
          <span>
            Đang tìm kiếm tin tức mới nhất từ web và biên tập lại bản báo cáo theo chủ đề của bạn...
          </span>
        </div>
      )}

      {/* Asymmetric 2-Column Editorial Reading Canvas (8 / 4) */}
      <div className="mt-9 grid grid-cols-1 gap-12 lg:grid-cols-12">
        {/* Main Report Column (67%) */}
        <div className="lg:col-span-8">
          {/* Tier 1: Lead Story */}
          {leadMatches && (
            <section aria-labelledby="lead-story-heading" className="border-b border-[#111315] pb-9">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C636E]">
                <span className="font-semibold text-[#1D3E78]">Tiêu điểm chính</span>
                <span aria-hidden="true">·</span>
                <span>{briefing.leadStory.topicName}</span>
                <span aria-hidden="true">·</span>
                <span>{briefing.leadStory.sourceName}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{briefing.leadStory.publishedLabel}</span>
              </div>

              <h2
                id="lead-story-heading"
                className="mt-3 font-serif text-2xl font-semibold leading-snug text-[#111315] text-balance sm:text-[1.85rem]"
              >
                {briefing.leadStory.headline}
              </h2>

              <p className="mt-4 max-w-[68ch] text-base leading-[1.75] text-[#24292F]">
                {briefing.leadStory.summary}
              </p>

              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-b border-[#E2E5E9] py-4 sm:grid-cols-12">
                <div className={briefing.leadStory.keyMetric ? 'sm:col-span-8' : 'sm:col-span-12'}>
                  <span className="block text-xs font-semibold text-[#111315]">
                    Ý nghĩa & tác động
                  </span>
                  <p className="mt-1 text-sm leading-relaxed text-[#3C424B]">
                    {briefing.leadStory.whyItMatters}
                  </p>
                </div>
                {briefing.leadStory.keyMetric && (
                  <div className="border-t border-[#E2E5E9] pt-3 sm:col-span-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
                    <span className="block text-xs font-medium text-[#5C636E]">
                      Con số đáng chú ý
                    </span>
                    <p className="mt-1 font-mono text-sm font-medium text-[#1D3E78] tabular-nums">
                      {briefing.leadStory.keyMetric}
                    </p>
                  </div>
                )}
              </div>

              <div className="print-hidden mt-5 flex flex-wrap items-center gap-4 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => onToggleBookmark(briefing.leadStory)}
                  aria-label={
                    bookmarkedIds.has(briefing.leadStory.id)
                      ? `Bỏ lưu tin "${briefing.leadStory.headline}"`
                      : `Lưu tin "${briefing.leadStory.headline}"`
                  }
                  className="inline-flex h-9 items-center gap-1.5 text-[#3C424B] transition-colors hover:text-[#1D3E78]"
                >
                  {bookmarkedIds.has(briefing.leadStory.id) ? (
                    <>
                      <BookmarkCheck className="h-4 w-4 text-[#1D3E78]" aria-hidden="true" />
                      <span className="text-[#1D3E78]">Đã lưu tin</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4" aria-hidden="true" />
                      <span>Lưu tin</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => void handleDeepDive(briefing.leadStory.id)}
                  disabled={deepDiveLoadingId === briefing.leadStory.id}
                  className="inline-flex h-9 items-center gap-1.5 text-[#3C424B] transition-colors hover:text-[#1D3E78] disabled:opacity-50"
                >
                  {deepDiveLoadingId === briefing.leadStory.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileSearch className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {deepDiveLoadingId === briefing.leadStory.id
                      ? 'Đang phân tích...'
                      : briefing.leadStory.deepDive
                      ? 'Cập nhật phân tích sâu'
                      : 'Phân tích sâu'}
                  </span>
                </button>

                {briefing.leadStory.sourceUrl && (
                  <a
                    href={briefing.leadStory.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 text-[#3C424B] transition-colors hover:text-[#1D3E78]"
                  >
                    <span>Đọc bài gốc</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>

              {renderDeepDiveBlock(briefing.leadStory)}
            </section>
          )}

          {/* Tier 2: Numbered Topic Report Entries */}
          <section aria-labelledby="details-heading" className="mt-9">
            <div className="flex items-baseline justify-between border-b border-[#E2E5E9] pb-3">
              <h2
                id="details-heading"
                className="font-serif text-xl font-semibold text-[#111315]"
              >
                Chi tiết theo chủ đề
              </h2>
              <span className="font-mono text-xs text-[#5C636E] tabular-nums">
                {filteredItems.length} bản tin
              </span>
            </div>

            {filteredItems.length === 0 && !leadMatches ? (
              <div className="py-12 text-center text-sm text-[#5C636E]">
                Chưa có bản tin nào cho chủ đề này trong số báo cáo hiện tại.
              </div>
            ) : filteredItems.length === 0 ? (
              <div className="py-8 text-sm text-[#5C636E]">
                Tất cả tin của chủ đề này đã được trình bày trong phần Tiêu điểm chính phía trên.
              </div>
            ) : (
              <div className="divide-y divide-[#E2E5E9]">
                {filteredItems.map((item, idx) => {
                  const isSaved = bookmarkedIds.has(item.id);
                  const isLoadingDive = deepDiveLoadingId === item.id;
                  return (
                    <div key={item.id} className="py-7">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C636E]">
                        <span className="font-mono font-medium text-[#1D3E78] tabular-nums">
                          {String(idx + 1).padStart(2, '0')}.
                        </span>
                        <span className="font-medium text-[#111315]">{item.topicName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{item.sourceName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{item.publishedLabel}</span>
                      </div>

                      <h3 className="mt-2 font-serif text-xl font-semibold leading-snug text-[#111315]">
                        {item.headline}
                      </h3>

                      <p className="mt-3 max-w-[68ch] text-[15px] leading-[1.7] text-[#24292F]">
                        {item.summary}
                      </p>

                      <div className="mt-3.5 space-y-1.5 text-sm text-[#3C424B]">
                        {item.whyItMatters && (
                          <p>
                            <span className="font-semibold text-[#111315]">Vì sao quan trọng: </span>
                            {item.whyItMatters}
                          </p>
                        )}
                        {item.keyMetric && (
                          <p className="font-mono text-xs text-[#1D3E78] tabular-nums">
                            Chỉ số nổi bật: {item.keyMetric}
                          </p>
                        )}
                      </div>

                      <div className="print-hidden mt-4 flex flex-wrap items-center gap-5 text-xs font-medium">
                        <button
                          type="button"
                          onClick={() => onToggleBookmark(item)}
                          aria-label={
                            isSaved
                              ? `Bỏ lưu tin "${item.headline}"`
                              : `Lưu tin "${item.headline}"`
                          }
                          className="inline-flex h-9 items-center gap-1.5 text-[#3C424B] transition-colors hover:text-[#1D3E78]"
                        >
                          {isSaved ? (
                            <>
                              <BookmarkCheck className="h-4 w-4 text-[#1D3E78]" aria-hidden="true" />
                              <span className="text-[#1D3E78]">Đã lưu</span>
                            </>
                          ) : (
                            <>
                              <Bookmark className="h-4 w-4" aria-hidden="true" />
                              <span>Lưu tin</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleDeepDive(item.id)}
                          disabled={isLoadingDive}
                          className="inline-flex h-9 items-center gap-1.5 text-[#3C424B] transition-colors hover:text-[#1D3E78] disabled:opacity-50"
                        >
                          {isLoadingDive ? (
                            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          ) : (
                            <FileSearch className="h-4 w-4" aria-hidden="true" />
                          )}
                          <span>
                            {isLoadingDive
                              ? 'Đang phân tích...'
                              : item.deepDive
                              ? 'Cập nhật phân tích'
                              : 'Phân tích sâu'}
                          </span>
                        </button>

                        {item.sourceUrl && (
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-9 items-center gap-1.5 text-[#3C424B] transition-colors hover:text-[#1D3E78]"
                          >
                            <span>Nguồn gốc</span>
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </div>

                      {renderDeepDiveBlock(item)}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Margin Rail (33%) */}
        <aside aria-label="Ghi chú biên và nguồn trích dẫn" className="space-y-10 lg:col-span-4">
          {/* Watch Signals Definition List */}
          <section className="border-t border-[#111315] pt-5">
            <h2 className="font-serif text-lg font-semibold text-[#111315]">
              Chỉ báo cần theo dõi
            </h2>
            <p className="mt-1 text-xs text-[#5C636E]">
              Các tín hiệu ngắn hạn được rút trích từ số báo cáo hôm nay
            </p>

            {briefing.watchSignals.length === 0 ? (
              <p className="mt-4 text-sm text-[#5C636E]">Chưa có chỉ báo bổ sung.</p>
            ) : (
              <dl className="mt-4 divide-y divide-[#E2E5E9]">
                {briefing.watchSignals.map((sig, idx) => (
                  <div key={idx} className="py-3.5">
                    <dt className="text-xs text-[#5C636E]">{sig.label}</dt>
                    <dd className="mt-1 font-medium text-[#111315] tabular-nums">{sig.value}</dd>
                    <dd className="mt-1 text-xs leading-relaxed text-[#4B525C]">{sig.note}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          {/* Verified Sources / Footnotes */}
          <section className="border-t border-[#E2E5E9] pt-5">
            <div className="flex items-baseline justify-between">
              <h2 className="font-serif text-lg font-semibold text-[#111315]">
                Nguồn tham chiếu
              </h2>
              <span className="font-mono text-xs text-[#5C636E] tabular-nums">
                {briefing.sources.length} nguồn
              </span>
            </div>
            <ol className="mt-4 space-y-3 text-xs leading-relaxed">
              {briefing.sources.map((src, idx) => (
                <li key={src.id} className="flex items-start gap-2.5">
                  <span className="font-mono text-[#5C636E] tabular-nums">
                    [{idx + 1}]
                  </span>
                  <div className="min-w-0">
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-medium text-[#111315] hover:text-[#1D3E78] hover:underline"
                    >
                      {src.title}
                    </a>
                    <span className="block font-mono text-[11px] text-[#5C636E]">
                      {src.domain}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* Saved Bookmarks Snapshot */}
          <section className="print-hidden border-t border-[#E2E5E9] pt-5">
            <div className="flex items-baseline justify-between">
              <h2 className="font-serif text-lg font-semibold text-[#111315]">
                Tin đã lưu
              </h2>
              <span className="font-mono text-xs text-[#5C636E] tabular-nums">
                {bookmarks.length} mục
              </span>
            </div>

            {bookmarks.length === 0 ? (
              <p className="mt-3 text-xs leading-relaxed text-[#5C636E]">
                Nhấn “Lưu tin” ở bất kỳ mục nào để giữ lại làm tài liệu tham khảo lâu dài.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {bookmarks.slice(0, 3).map((bm) => (
                  <div
                    key={bm.id}
                    className="border-b border-[#ECEFF3] pb-3 last:border-b-0"
                  >
                    <p className="text-xs text-[#5C636E]">
                      {bm.item.topicName} · {bm.briefingDate}
                    </p>
                    <p className="mt-1 text-sm font-medium leading-snug text-[#111315]">
                      {bm.item.headline}
                    </p>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={onOpenArchiveBookmarks}
                  className="text-xs font-medium text-[#1D3E78] hover:underline"
                >
                  Xem toàn bộ tin đã lưu
                </button>
              </div>
            )}
          </section>
        </aside>
      </div>
    </article>
  );
}
