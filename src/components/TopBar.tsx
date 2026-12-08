import { useState } from 'react';
import { Menu, RefreshCw, X } from 'lucide-react';

export type AppView = 'today' | 'topics' | 'archive' | 'schedule';

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onGenerateNow: () => void;
  isGenerating: boolean;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'today', label: 'Báo cáo hôm nay' },
  { id: 'topics', label: 'Chủ đề theo dõi' },
  { id: 'archive', label: 'Kho lưu trữ' },
  { id: 'schedule', label: 'Lịch tự động' },
];

export function TopBar({
  activeView,
  onNavigate,
  onGenerateNow,
  isGenerating,
}: TopBarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelectView = (view: AppView) => {
    onNavigate(view);
    setMobileMenuOpen(false);
  };

  return (
    <header className="print-hidden sticky top-0 z-30 border-b border-[#E2E5E9] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-5 sm:px-8 lg:px-10">
        {/* Zone 1: Single-element editorial wordmark */}
        <button
          type="button"
          onClick={() => handleSelectView('today')}
          className="font-serif text-xl font-semibold tracking-tight text-[#111315] whitespace-nowrap shrink-0 transition-colors hover:text-[#1D3E78] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D3E78]"
        >
          Bản Tin Riêng
        </button>

        {/* Zone 2: 4 concise single-line text links */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C636E]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectView(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D3E78] ${
                  isActive
                    ? 'text-[#111315] font-semibold after:absolute after:right-0 after:bottom-[-20px] after:left-0 after:h-[2px] after:bg-[#1D3E78]'
                    : 'hover:text-[#111315]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action (+ compact mobile menu button on small screens) */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onGenerateNow}
            disabled={isGenerating}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-sm bg-[#1D3E78] px-4 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors duration-150 hover:bg-[#16305E] disabled:cursor-not-allowed disabled:opacity-65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D3E78]"
          >
            <RefreshCw
              className={`h-4 w-4 ${isGenerating ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isGenerating ? 'Đang tổng hợp...' : 'Tổng hợp ngay'}</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-[#E2E5E9] text-[#111315] md:hidden hover:bg-[#F1F3F5] focus-visible:outline-2 focus-visible:outline-[#1D3E78]"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileMenuOpen && (
        <nav
          aria-label="Điều hướng di động"
          className="border-t border-[#E2E5E9] bg-white px-5 py-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectView(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex h-11 items-center justify-between px-3 text-left text-sm transition-colors ${
                    isActive
                      ? 'bg-[#F1F3F5] font-semibold text-[#1D3E78]'
                      : 'text-[#3C424B] hover:bg-[#F8F9FA]'
                  }`}
                >
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
