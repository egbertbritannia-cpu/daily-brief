export type TopicPriority = 'high' | 'medium' | 'watch';

export type BriefingLength = 'short' | 'standard' | 'deep';

export type BriefingTone = 'executive' | 'analytical' | 'bullet';

export type LanguageStyle = 'vi' | 'vi_en_terms';

export interface TrackedTopic {
  id: string;
  name: string;
  keywords: string;
  priority: TopicPriority;
  active: boolean;
  createdAt: string;
}

export interface BriefingSource {
  id: string;
  title: string;
  url: string;
  domain: string;
}

export interface BriefingItem {
  id: string;
  topicId: string;
  topicName: string;
  headline: string;
  summary: string;
  whyItMatters: string;
  keyMetric?: string;
  sourceName: string;
  sourceUrl?: string;
  publishedLabel: string;
  deepDive?: {
    context: string;
    impact: string;
    watchNext: string;
    generatedAt: string;
  };
}

export interface WatchSignal {
  label: string;
  value: string;
  note: string;
}

export interface DailyBriefing {
  id: string;
  editionNumber: number;
  dateKey: string; // YYYY-MM-DD
  dateDisplay: string;
  generatedAt: string;
  generationMode: 'auto' | 'manual' | 'sample';
  readMinutes: number;
  title: string;
  subtitle: string;
  executiveOverview: string[];
  leadStory: BriefingItem;
  items: BriefingItem[];
  watchSignals: WatchSignal[];
  sources: BriefingSource[];
  topicsCovered: string[];
}

export interface BriefingSettings {
  autoRunEnabled: boolean;
  autoRunTime: string; // HH:mm in local time
  autoRunOnOpen: boolean;
  timezone: string;
  length: BriefingLength;
  tone: BriefingTone;
  languageStyle: LanguageStyle;
  readerName: string;
}

export interface BookmarkedStory {
  id: string;
  briefingId: string;
  briefingDate: string;
  item: BriefingItem;
  savedAt: string;
}

export interface BriefingStoreState {
  topics: TrackedTopic[];
  settings: BriefingSettings;
  briefings: DailyBriefing[];
  bookmarks: BookmarkedStory[];
  lastAutoRunDate: string | null;
}
