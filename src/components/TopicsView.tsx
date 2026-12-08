import { useState, type FormEvent } from 'react';
import { Pause, Play, Plus, Trash2 } from 'lucide-react';
import type { TopicPriority, TrackedTopic } from '../types/briefing';
import { SUGGESTED_TOPICS } from '../data/seedData';

interface TopicsViewProps {
  topics: TrackedTopic[];
  onAddTopic: (input: {
    name: string;
    keywords: string;
    priority: TopicPriority;
  }) => Promise<void>;
  onToggleTopic: (id: string, active: boolean) => Promise<void>;
  onChangePriority: (id: string, priority: TopicPriority) => Promise<void>;
  onDeleteTopic: (id: string) => Promise<void>;
}

const PRIORITY_LABELS: Record<TopicPriority, string> = {
  high: 'Ưu tiên cao',
  medium: 'Trung bình',
  watch: 'Theo dõi nhẹ',
};

export function TopicsView({
  topics,
  onAddTopic,
  onToggleTopic,
  onChangePriority,
  onDeleteTopic,
}: TopicsViewProps) {
  const [name, setName] = useState('');
  const [keywords, setKeywords] = useState('');
  const [priority, setPriority] = useState<TopicPriority>('high');
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const activeCount = topics.filter((t) => t.active).length;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setFormError('Vui lòng nhập tên chủ đề tối thiểu 2 ký tự.');
      return;
    }

    setFormError(null);
    setIsSubmitting(true);
    try {
      await onAddTopic({ name: trimmed, keywords: keywords.trim(), priority });
      setName('');
      setKeywords('');
      setPriority('high');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Không thể thêm chủ đề lúc này.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickAdd = async (suggestion: (typeof SUGGESTED_TOPICS)[number]) => {
    setFormError(null);
    try {
      await onAddTopic(suggestion);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Không thể thêm chủ đề gợi ý.');
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-5 py-8 sm:px-8 lg:px-10 lg:py-12">
      <header className="border-b border-[#111315] pb-7">
        <p className="font-mono text-xs text-[#5C636E] tabular-nums">
          Danh mục cá nhân · {activeCount} chủ đề đang hoạt động / {topics.length} tổng số
        </p>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-[#111315] text-balance sm:text-4xl">
          Chủ đề bạn quan tâm hằng ngày
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#4B525C]">
          Mỗi buổi sáng, hệ thống sẽ ưu tiên quét tin tức mới nhất theo đúng các chủ đề và từ khóa
          bạn thiết lập tại đây để biên tập thành một bản báo cáo ngắn gọn.
        </p>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
        {/* Left: Tracked Topics List (7 cols) */}
        <section aria-labelledby="tracked-list-heading" className="lg:col-span-7">
          <div className="flex items-baseline justify-between border-b border-[#E2E5E9] pb-3">
            <h2
              id="tracked-list-heading"
              className="font-serif text-xl font-semibold text-[#111315]"
            >
              Danh sách đang theo dõi
            </h2>
            <span className="font-mono text-xs text-[#5C636E] tabular-nums">
              {activeCount} đang bật
            </span>
          </div>

          {topics.length === 0 ? (
            <div className="border-b border-[#E2E5E9] py-12 text-center text-sm text-[#5C636E]">
              Bạn chưa thêm chủ đề nào. Hãy tạo chủ đề đầu tiên ở khung bên phải hoặc chọn nhanh từ
              gợi ý bên dưới.
            </div>
          ) : (
            <ul className="divide-y divide-[#E2E5E9]">
              {topics.map((topic, index) => (
                <li
                  key={topic.id}
                  className={`py-6 transition-opacity ${topic.active ? 'opacity-100' : 'opacity-60'}`}
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C636E]">
                        <span className="font-mono text-[#1D3E78] tabular-nums">
                          {String(index + 1).padStart(2, '0')}.
                        </span>
                        <span>{topic.active ? 'Đang tổng hợp mỗi ngày' : 'Đang tạm dừng'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{PRIORITY_LABELS[topic.priority]}</span>
                      </div>

                      <h3 className="mt-1.5 font-serif text-xl font-semibold text-[#111315]">
                        {topic.name}
                      </h3>

                      {topic.keywords ? (
                        <p className="mt-1.5 text-sm leading-relaxed text-[#4B525C]">
                          Từ khóa trọng tâm: {topic.keywords}
                        </p>
                      ) : (
                        <p className="mt-1.5 text-sm italic text-[#767E8A]">
                          Không giới hạn từ khóa — theo dõi toàn diện chủ đề này
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      <label htmlFor={`priority-${topic.id}`} className="sr-only">
                        Mức ưu tiên cho {topic.name}
                      </label>
                      <select
                        id={`priority-${topic.id}`}
                        value={topic.priority}
                        onChange={(e) =>
                          void onChangePriority(topic.id, e.target.value as TopicPriority)
                        }
                        className="h-9 rounded-sm border border-[#D4D9E0] bg-white px-2.5 text-xs font-medium text-[#111315] focus:border-[#1D3E78] focus:outline-none"
                      >
                        <option value="high">Ưu tiên cao</option>
                        <option value="medium">Trung bình</option>
                        <option value="watch">Theo dõi nhẹ</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => void onToggleTopic(topic.id, !topic.active)}
                        aria-label={
                          topic.active
                            ? `Tạm dừng chủ đề ${topic.name}`
                            : `Kích hoạt chủ đề ${topic.name}`
                        }
                        className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-[#D4D9E0] bg-white px-3 text-xs font-medium text-[#111315] whitespace-nowrap hover:bg-[#F1F3F5]"
                      >
                        {topic.active ? (
                          <>
                            <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Tạm dừng</span>
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Bật lại</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => void onDeleteTopic(topic.id)}
                        aria-label={`Xóa chủ đề ${topic.name}`}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-[#E2E5E9] bg-white text-[#5C636E] transition-colors hover:border-[#FCA5A5] hover:text-[#991B1B]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Right: Add New Topic Form + Quick Suggestions (5 cols) */}
        <aside className="space-y-10 lg:col-span-5">
          <section
            aria-labelledby="add-topic-heading"
            className="border border-[#E2E5E9] bg-white p-6"
          >
            <h2
              id="add-topic-heading"
              className="font-serif text-xl font-semibold text-[#111315]"
            >
              Thêm chủ đề mới
            </h2>
            <p className="mt-1.5 text-sm text-[#5C636E]">
              Càng rõ lĩnh vực và từ khóa, bản tóm tắt hằng ngày càng sát mối quan tâm của bạn.
            </p>

            <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="new-topic-name"
                  className="block text-xs font-semibold text-[#111315]"
                >
                  Tên chủ đề
                </label>
                <input
                  id="new-topic-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ví dụ: Bán dẫn & Chuỗi cung ứng"
                  className="mt-1.5 h-10 w-full rounded-sm border border-[#D4D9E0] bg-white px-3 text-sm text-[#111315] placeholder:text-[#8A929E] focus:border-[#1D3E78] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="new-topic-keywords"
                  className="block text-xs font-semibold text-[#111315]"
                >
                  Từ khóa hoặc góc nhìn ưu tiên (không bắt buộc)
                </label>
                <textarea
                  id="new-topic-keywords"
                  rows={3}
                  value={keywords}
                  onChange={(e) => setKeywords(e.target.value)}
                  placeholder="Ví dụ: TSMC, Nvidia, chính sách hỗ trợ tại Việt Nam, số liệu xuất khẩu"
                  className="mt-1.5 w-full rounded-sm border border-[#D4D9E0] bg-white p-3 text-sm text-[#111315] placeholder:text-[#8A929E] focus:border-[#1D3E78] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="new-topic-priority"
                  className="block text-xs font-semibold text-[#111315]"
                >
                  Mức độ ưu tiên trong báo cáo
                </label>
                <select
                  id="new-topic-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TopicPriority)}
                  className="mt-1.5 h-10 w-full rounded-sm border border-[#D4D9E0] bg-white pr-8 pl-3 text-sm text-[#111315] focus:border-[#1D3E78] focus:outline-none"
                >
                  <option value="high">Ưu tiên cao — Luôn có mặt ở nhóm tin chính</option>
                  <option value="medium">Trung bình — Tóm tắt khi có diễn biến nổi bật</option>
                  <option value="watch">Theo dõi nhẹ — Chỉ báo khi có biến động lớn</option>
                </select>
              </div>

              {formError && (
                <p role="alert" className="text-xs font-medium text-[#991B1B]">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm bg-[#1D3E78] px-4 text-sm font-medium text-white transition-colors hover:bg-[#16305E] disabled:opacity-60"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{isSubmitting ? 'Đang lưu...' : 'Thêm vào danh sách theo dõi'}</span>
              </button>
            </form>
          </section>

          <section aria-labelledby="suggested-topics-heading" className="border-t border-[#E2E5E9] pt-6">
            <h2
              id="suggested-topics-heading"
              className="font-serif text-lg font-semibold text-[#111315]"
            >
              Gợi ý chủ đề nhanh
            </h2>
            <p className="mt-1 text-xs text-[#5C636E]">
              Nhấn để bổ sung ngay vào danh sách theo dõi cá nhân của bạn
            </p>
            <div className="mt-4 divide-y divide-[#E2E5E9]">
              {SUGGESTED_TOPICS.map((item) => {
                const alreadyExists = topics.some(
                  (t) => t.name.toLowerCase() === item.name.toLowerCase()
                );
                return (
                  <div
                    key={item.name}
                    className="flex items-start justify-between gap-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#111315]">{item.name}</p>
                      <p className="mt-0.5 text-xs text-[#5C636E]">{item.keywords}</p>
                    </div>
                    <button
                      type="button"
                      disabled={alreadyExists}
                      onClick={() => void handleQuickAdd(item)}
                      className="h-8 shrink-0 rounded-sm border border-[#D4D9E0] bg-white px-3 text-xs font-medium text-[#111315] whitespace-nowrap hover:bg-[#F1F3F5] disabled:cursor-default disabled:opacity-50"
                    >
                      {alreadyExists ? 'Đã thêm' : 'Thêm'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
