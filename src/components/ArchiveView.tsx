import { useMemo, useState } from 'react';
import { ArrowRight, BookmarkX, ExternalLink, Search } from 'lucide-react';
import type { BookmarkedStory, BriefingItem, DailyBriefing } from '../types/briefing';
import { normalizeVietnamese, searchBriefings } from '../utils/briefingLogic';
import { EditorialImage } from './EditorialImage';

const ARCHIVE_IMAGE_PATH =
  '/src/assets/images/editorial_archive_library_1796573707490.jpg';

interface ArchiveViewProps {
  briefings: DailyBriefing[];
  bookmarks: BookmarkedStory[];
  initialTab?: 'editions' | 'bookmarks';
  onOpenBriefing: (briefingId: string) => void;
  onRemoveBookmark: (item: BriefingItem, briefingId: string, briefingDate: string) => void;
}

export function ArchiveView({
  briefings,
  bookmarks,
  initialTab = 'editions',
  onOpenBriefing,
  onRemoveBookmark,
}: ArchiveViewProps) {
  const [tab, setTab] = useState<'editions' | 'bookmarks'>(initialTab);
  const [query, setQuery] = useState('');

  const filteredBriefings = useMemo(
    () => searchBriefings(briefings, query),
    [briefings, query]
  );

  const filteredBookmarks = useMemo(() => {
    const clean = normalizeVietnamese(query);
    if (!clean) return bookmarks;
    return bookmarks.filter((bm) =>
      normalizeVietnamese(
        `${bm.item.headline} ${bm.item.summary} ${bm.item.topicName} ${bm.briefingDate}`
      ).includes(clean)
    );
  }, [bookmarks, query]);

  return (
    <div className="mx-auto max-w-[1200px] px-5 py-8 sm:px-8 lg:px-10 lg:py-12">
      {/* Header Split */}
      <header className="grid grid-cols-1 gap-8 border-b border-[#111315] pb-8 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <p className="font-mono text-xs text-[#5C636E] tabular-nums">
              Lưu trữ cá nhân · {briefings.length} số báo cáo · {bookmarks.length} tin đã lưu
            </p>
            <h1 className="mt-3 font-serif text-3xl font-semibold text-[#111315] text-balance sm:text-4xl">
              Kho lưu trữ báo cáo & tin đánh dấu
            </h1>
            <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#4B525C]">
              Tra cứu nhanh lại các bản tin sáng trước đây hoặc đọc lại những diễn biến quan trọng
              mà bạn đã đánh dấu để đối chiếu theo thời gian.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div role="tablist" aria-label="Phân loại lưu trữ" className="flex items-center gap-1.5">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'editions'}
                onClick={() => setTab('editions')}
                className={`h-9 rounded-sm px-4 text-xs font-medium whitespace-nowrap transition-colors ${
                  tab === 'editions'
                    ? 'bg-[#111315] text-white'
                    : 'bg-[#ECEFF3] text-[#3C424B] hover:bg-[#E2E6EC]'
                }`}
              >
                Các số báo cáo ({briefings.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'bookmarks'}
                onClick={() => setTab('bookmarks')}
                className={`h-9 rounded-sm px-4 text-xs font-medium whitespace-nowrap transition-colors ${
                  tab === 'bookmarks'
                    ? 'bg-[#111315] text-white'
                    : 'bg-[#ECEFF3] text-[#3C424B] hover:bg-[#E2E6EC]'
                }`}
              >
                Tin đã đánh dấu ({bookmarks.length})
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <EditorialImage
            src={ARCHIVE_IMAGE_PATH}
            alt="Phòng đọc và lưu trữ ấn phẩm định kỳ"
            className="h-full"
            aspectClass="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[200px]"
          />
        </div>
      </header>

      {/* Search Bar */}
      <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-md">
          <label htmlFor="archive-search" className="sr-only">
            Tìm kiếm trong kho lưu trữ
          </label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#5C636E]"
            aria-hidden="true"
          />
          <input
            id="archive-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm theo tiêu đề, chủ đề hoặc từ khóa..."
            className="h-10 w-full rounded-sm border border-[#D4D9E0] bg-white pr-4 pl-10 text-sm text-[#111315] placeholder:text-[#8A929E] focus:border-[#1D3E78] focus:outline-none"
          />
        </div>
        <p className="font-mono text-xs text-[#5C636E] tabular-nums">
          {tab === 'editions'
            ? `Hiển thị ${filteredBriefings.length} / ${briefings.length} số`
            : `Hiển thị ${filteredBookmarks.length} / ${bookmarks.length} tin đã lưu`}
        </p>
      </div>

      {/* Tab Content */}
      {tab === 'editions' ? (
        <section aria-label="Danh sách số báo cáo đã phát hành" className="mt-6">
          {filteredBriefings.length === 0 ? (
            <div className="border-t border-[#E2E5E9] py-14 text-center text-sm text-[#5C636E]">
              Không tìm thấy số báo cáo nào khớp với từ khóa “{query}”.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E5E9] border-t border-[#E2E5E9]">
              {filteredBriefings.map((briefing) => (
                <div
                  key={briefing.id}
                  className="grid grid-cols-1 gap-4 py-7 lg:grid-cols-12 lg:items-start lg:gap-8"
                >
                  <div className="font-mono text-xs text-[#5C636E] tabular-nums lg:col-span-3">
                    <p className="font-medium text-[#1D3E78]">Số #{briefing.editionNumber}</p>
                    <p className="mt-1">{briefing.dateDisplay}</p>
                    <p className="mt-1">
                      {briefing.readMinutes} phút đọc · {1 + briefing.items.length} mục tin
                    </p>
                  </div>

                  <div className="lg:col-span-7">
                    <h2 className="font-serif text-xl font-semibold leading-snug text-[#111315]">
                      {briefing.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-[#4B525C]">
                      {briefing.executiveOverview[0]}
                    </p>
                    <p className="mt-2.5 text-xs text-[#5C636E]">
                      Chủ đề: {briefing.topicsCovered.join(' · ')}
                    </p>
                  </div>

                  <div className="flex lg:col-span-2 lg:justify-end">
                    <button
                      type="button"
                      onClick={() => onOpenBriefing(briefing.id)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-[#D4D9E0] bg-white px-4 text-xs font-medium text-[#111315] whitespace-nowrap transition-colors hover:border-[#1D3E78] hover:text-[#1D3E78]"
                    >
                      <span>Mở báo cáo</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : (
        <section aria-label="Danh sách tin đã đánh dấu" className="mt-6">
          {filteredBookmarks.length === 0 ? (
            <div className="border-t border-[#E2E5E9] py-14 text-center text-sm text-[#5C636E]">
              {bookmarks.length === 0
                ? 'Bạn chưa đánh dấu tin nào. Nhấn “Lưu tin” trong bản báo cáo để lưu lại tại đây.'
                : `Không tìm thấy tin đã lưu nào khớp với “${query}”.`}
            </div>
          ) : (
            <div className="divide-y divide-[#E2E5E9] border-t border-[#E2E5E9]">
              {filteredBookmarks.map((bm) => (
                <div key={bm.id} className="py-7">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C636E]">
                      <span className="font-medium text-[#1D3E78]">{bm.item.topicName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{bm.briefingDate}</span>
                      <span aria-hidden="true">·</span>
                      <span>{bm.item.sourceName}</span>
                    </div>
                    <div className="flex items-center gap-4 text-xs font-medium">
                      {bm.item.sourceUrl && (
                        <a
                          href={bm.item.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#3C424B] hover:text-[#1D3E78]"
                        >
                          <span>Đọc nguồn</span>
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveBookmark(bm.item, bm.briefingId, bm.briefingDate)}
                        aria-label={`Bỏ lưu "${bm.item.headline}"`}
                        className="inline-flex items-center gap-1 text-[#5C636E] hover:text-[#991B1B]"
                      >
                        <BookmarkX className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Bỏ lưu</span>
                      </button>
                    </div>
                  </div>

                  <h3 className="mt-2 font-serif text-xl font-semibold text-[#111315]">
                    {bm.item.headline}
                  </h3>
                  <p className="mt-2 max-w-[70ch] text-sm leading-relaxed text-[#24292F]">
                    {bm.item.summary}
                  </p>
                  {bm.item.whyItMatters && (
                    <p className="mt-2 max-w-[70ch] text-sm text-[#4B525C]">
                      <span className="font-semibold text-[#111315]">Ý nghĩa: </span>
                      {bm.item.whyItMatters}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
