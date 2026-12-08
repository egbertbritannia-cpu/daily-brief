import { useEffect, useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import type {
  BriefingLength,
  BriefingSettings,
  BriefingTone,
  LanguageStyle,
} from '../types/briefing';

interface ScheduleViewProps {
  settings: BriefingSettings;
  lastAutoRunDate: string | null;
  onSaveSettings: (patch: Partial<BriefingSettings>) => Promise<void>;
}

const TIME_PRESETS = ['06:30', '07:00', '08:00', '12:00', '18:00'];

export function ScheduleView({
  settings,
  lastAutoRunDate,
  onSaveSettings,
}: ScheduleViewProps) {
  const [draft, setDraft] = useState<BriefingSettings>(settings);
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    setDraft(settings);
  }, [settings]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);
    setSavedNotice(false);
    try {
      await onSaveSettings(draft);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Không thể lưu cấu hình.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-5 py-8 sm:px-8 lg:px-10 lg:py-12">
      <header className="border-b border-[#111315] pb-7">
        <p className="font-mono text-xs text-[#5C636E] tabular-nums">
          Cấu hình cá nhân · Múi giờ {draft.timezone}
          {lastAutoRunDate ? ` · Lần chạy tự động gần nhất: ${lastAutoRunDate}` : ''}
        </p>
        <h1 className="mt-3 font-serif text-3xl font-semibold text-[#111315] text-balance sm:text-4xl">
          Lịch tổng hợp tự động & định dạng báo cáo
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#4B525C]">
          Thiết lập khung giờ tự động tạo báo cáo mỗi ngày cùng độ dài và văn phong tóm tắt phù
          hợp nhất với thói quen đọc của riêng bạn.
        </p>
      </header>

      <form onSubmit={(e) => void handleSubmit(e)} className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-12">
        {/* Column 1: Automation Schedule (6 cols) */}
        <section aria-labelledby="automation-heading" className="space-y-6 lg:col-span-6">
          <div className="border-b border-[#E2E5E9] pb-3">
            <h2
              id="automation-heading"
              className="font-serif text-xl font-semibold text-[#111315]"
            >
              01. Lịch chạy tự động hằng ngày
            </h2>
          </div>

          <div className="flex items-start justify-between gap-4 border-b border-[#E2E5E9] pb-5">
            <div>
              <label
                htmlFor="auto-run-enabled"
                className="text-sm font-semibold text-[#111315]"
              >
                Bật tự động tổng hợp mỗi ngày
              </label>
              <p className="mt-1 text-xs leading-relaxed text-[#5C636E]">
                Hệ thống tự động quét tin mới và lập báo cáo ngay khi tới khung giờ đã hẹn.
              </p>
            </div>
            <input
              id="auto-run-enabled"
              type="checkbox"
              checked={draft.autoRunEnabled}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, autoRunEnabled: e.target.checked }))
              }
              className="mt-1 h-5 w-5 accent-[#1D3E78]"
            />
          </div>

          <div className="space-y-3 border-b border-[#E2E5E9] pb-6">
            <label htmlFor="auto-run-time" className="block text-sm font-semibold text-[#111315]">
              Giờ phát hành báo cáo hằng ngày
            </label>
            <div className="flex flex-wrap items-center gap-3">
              <input
                id="auto-run-time"
                type="time"
                value={draft.autoRunTime}
                disabled={!draft.autoRunEnabled}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, autoRunTime: e.target.value }))
                }
                className="h-10 rounded-sm border border-[#D4D9E0] bg-white px-3 font-mono text-sm text-[#111315] tabular-nums focus:border-[#1D3E78] focus:outline-none disabled:opacity-50"
              />

              <div className="flex flex-wrap items-center gap-1.5">
                {TIME_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    disabled={!draft.autoRunEnabled}
                    onClick={() => setDraft((prev) => ({ ...prev, autoRunTime: preset }))}
                    className={`h-9 rounded-sm px-3 font-mono text-xs tabular-nums transition-colors disabled:opacity-45 ${
                      draft.autoRunTime === preset
                        ? 'bg-[#111315] text-white'
                        : 'bg-[#ECEFF3] text-[#3C424B] hover:bg-[#E2E6EC]'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-start justify-between gap-4 border-b border-[#E2E5E9] pb-5">
            <div>
              <label
                htmlFor="auto-run-on-open"
                className="text-sm font-semibold text-[#111315]"
              >
                Tự động cập nhật khi mở ứng dụng
              </label>
              <p className="mt-1 text-xs leading-relaxed text-[#5C636E]">
                Nếu hôm nay chưa có bản báo cáo thời sự trực tuyến, tự động tổng hợp ngay khi bạn mở
                ứng dụng.
              </p>
            </div>
            <input
              id="auto-run-on-open"
              type="checkbox"
              checked={draft.autoRunOnOpen}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, autoRunOnOpen: e.target.checked }))
              }
              className="mt-1 h-5 w-5 accent-[#1D3E78]"
            />
          </div>

          <div>
            <label htmlFor="reader-name" className="block text-sm font-semibold text-[#111315]">
              Tên hiển thị trên đầu trang báo cáo
            </label>
            <input
              id="reader-name"
              type="text"
              value={draft.readerName}
              onChange={(e) => setDraft((prev) => ({ ...prev, readerName: e.target.value }))}
              placeholder="Ví dụ: Dương, Anh Minh, hoặc Tôi"
              className="mt-2 h-10 w-full max-w-sm rounded-sm border border-[#D4D9E0] bg-white px-3 text-sm text-[#111315] focus:border-[#1D3E78] focus:outline-none"
            />
          </div>
        </section>

        {/* Column 2: Report Format & Editorial Style (6 cols) */}
        <section aria-labelledby="format-heading" className="space-y-6 lg:col-span-6">
          <div className="border-b border-[#E2E5E9] pb-3">
            <h2 id="format-heading" className="font-serif text-xl font-semibold text-[#111315]">
              02. Độ dài & văn phong bản báo cáo
            </h2>
          </div>

          <fieldset className="space-y-2.5">
            <legend className="text-sm font-semibold text-[#111315]">
              Độ dài mục tiêu mỗi số
            </legend>
            {(
              [
                {
                  id: 'short' as BriefingLength,
                  title: 'Siêu gọn · 3 phút đọc',
                  desc: '1 tiêu điểm chính và 3 bản tin cô đọng nhất, mỗi tin tối đa 2 câu.',
                },
                {
                  id: 'standard' as BriefingLength,
                  title: 'Tiêu chuẩn · 5 phút đọc',
                  desc: '1 tiêu điểm chính và 4–5 tin quan trọng kèm đánh giá tác động ngắn gọn.',
                },
                {
                  id: 'deep' as BriefingLength,
                  title: 'Chuyên sâu · 8 phút đọc',
                  desc: 'Phủ đầy đủ mọi chủ đề đang bật với số liệu, bối cảnh và chỉ báo theo dõi.',
                },
              ] as const
            ).map((opt) => (
              <label
                key={opt.id}
                className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                  draft.length === opt.id
                    ? 'border-[#1D3E78] bg-[#F4F7FC]'
                    : 'border-[#E2E5E9] bg-white hover:bg-[#F8F9FA]'
                }`}
              >
                <input
                  type="radio"
                  name="briefing-length"
                  value={opt.id}
                  checked={draft.length === opt.id}
                  onChange={() => setDraft((prev) => ({ ...prev, length: opt.id }))}
                  className="mt-1 accent-[#1D3E78]"
                />
                <div>
                  <span className="block text-sm font-semibold text-[#111315]">{opt.title}</span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[#5C636E]">
                    {opt.desc}
                  </span>
                </div>
              </label>
            ))}
          </fieldset>

          <fieldset className="space-y-2.5">
            <legend className="text-sm font-semibold text-[#111315]">Văn phong trình bày</legend>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {(
                [
                  { id: 'executive' as BriefingTone, label: 'Báo cáo điều hành' },
                  { id: 'analytical' as BriefingTone, label: 'Phân tích chuyên sâu' },
                  { id: 'bullet' as BriefingTone, label: 'Điểm tin cực nhanh' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDraft((prev) => ({ ...prev, tone: opt.id }))}
                  aria-pressed={draft.tone === opt.id}
                  className={`h-11 rounded-sm border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                    draft.tone === opt.id
                      ? 'border-[#1D3E78] bg-[#1D3E78] text-white'
                      : 'border-[#D4D9E0] bg-white text-[#111315] hover:bg-[#F1F3F5]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div>
            <label htmlFor="language-style" className="block text-sm font-semibold text-[#111315]">
              Thuật ngữ ngôn ngữ
            </label>
            <select
              id="language-style"
              value={draft.languageStyle}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  languageStyle: e.target.value as LanguageStyle,
                }))
              }
              className="mt-2 h-10 w-full rounded-sm border border-[#D4D9E0] bg-white px-3 text-sm text-[#111315] focus:border-[#1D3E78] focus:outline-none"
            >
              <option value="vi">Thuần tiếng Việt chuẩn mực</option>
              <option value="vi_en_terms">
                Tiếng Việt kèm thuật ngữ tiếng Anh chuyên ngành
              </option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex h-10 items-center justify-center rounded-sm bg-[#1D3E78] px-6 text-sm font-medium text-white transition-colors hover:bg-[#16305E] disabled:opacity-60"
            >
              {isSaving ? 'Đang lưu...' : 'Lưu cấu hình'}
            </button>

            {savedNotice && (
              <span
                role="status"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#14532D]"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Đã lưu lịch tự động và định dạng báo cáo</span>
              </span>
            )}

            {errorMessage && (
              <span role="alert" className="text-sm text-[#991B1B]">
                {errorMessage}
              </span>
            )}
          </div>
        </section>
      </form>
    </div>
  );
}
