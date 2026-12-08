import fs from 'node:fs';
import path from 'node:path';
import type {
  BookmarkedStory,
  BriefingItem,
  BriefingSettings,
  BriefingStoreState,
  DailyBriefing,
  TrackedTopic,
} from '../types/briefing.ts';
import { createInitialSeedState } from '../data/seedData.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'briefing-store.json');

let cachedState: BriefingStoreState | null = null;

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadStore(): BriefingStoreState {
  if (cachedState) return cachedState;

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw) as BriefingStoreState;
      if (parsed && Array.isArray(parsed.topics) && Array.isArray(parsed.briefings)) {
        cachedState = parsed;
        return cachedState;
      }
    }
  } catch (err) {
    console.error('[store] Failed to read existing store, re-seeding:', err);
  }

  cachedState = createInitialSeedState(new Date());
  saveStore(cachedState);
  return cachedState;
}

export function saveStore(state: BriefingStoreState): void {
  cachedState = state;
  ensureDataDir();
  const tempPath = `${STORE_PATH}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(state, null, 2), 'utf-8');
  fs.renameSync(tempPath, STORE_PATH);
}

export function addTopic(input: {
  name: string;
  keywords: string;
  priority: TrackedTopic['priority'];
}): TrackedTopic {
  const state = loadStore();
  const trimmedName = input.name.trim();
  const topic: TrackedTopic = {
    id: `topic-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: trimmedName,
    keywords: input.keywords.trim(),
    priority: input.priority,
    active: true,
    createdAt: new Date().toISOString(),
  };
  state.topics = [topic, ...state.topics];
  saveStore(state);
  return topic;
}

export function updateTopic(
  id: string,
  patch: Partial<Pick<TrackedTopic, 'name' | 'keywords' | 'priority' | 'active'>>
): TrackedTopic | null {
  const state = loadStore();
  const index = state.topics.findIndex((t) => t.id === id);
  if (index === -1) return null;

  const existing = state.topics[index];
  const updated: TrackedTopic = {
    ...existing,
    ...patch,
    name: patch.name !== undefined ? patch.name.trim() : existing.name,
    keywords: patch.keywords !== undefined ? patch.keywords.trim() : existing.keywords,
  };
  state.topics[index] = updated;
  saveStore(state);
  return updated;
}

export function deleteTopic(id: string): boolean {
  const state = loadStore();
  const before = state.topics.length;
  state.topics = state.topics.filter((t) => t.id !== id);
  if (state.topics.length === before) return false;
  saveStore(state);
  return true;
}

export function updateSettings(patch: Partial<BriefingSettings>): BriefingSettings {
  const state = loadStore();
  state.settings = {
    ...state.settings,
    ...patch,
  };
  saveStore(state);
  return state.settings;
}

export function prependBriefing(briefing: DailyBriefing): DailyBriefing {
  const state = loadStore();
  // Replace sample briefing of the same date if generating a real briefing today
  const filtered = state.briefings.filter(
    (b) => !(b.dateKey === briefing.dateKey && b.generationMode === 'sample')
  );
  state.briefings = [briefing, ...filtered].slice(0, 60);
  if (briefing.generationMode === 'auto') {
    state.lastAutoRunDate = briefing.dateKey;
  }
  saveStore(state);
  return briefing;
}

export function saveDeepDiveToItem(
  briefingId: string,
  itemId: string,
  deepDive: NonNullable<BriefingItem['deepDive']>
): DailyBriefing | null {
  const state = loadStore();
  const briefing = state.briefings.find((b) => b.id === briefingId);
  if (!briefing) return null;

  if (briefing.leadStory.id === itemId) {
    briefing.leadStory = { ...briefing.leadStory, deepDive };
  } else {
    briefing.items = briefing.items.map((item) =>
      item.id === itemId ? { ...item, deepDive } : item
    );
  }
  saveStore(state);
  return briefing;
}

export function toggleBookmark(params: {
  briefingId: string;
  briefingDate: string;
  item: BriefingItem;
}): { saved: boolean; bookmarks: BookmarkedStory[] } {
  const state = loadStore();
  const exists = state.bookmarks.some((b) => b.item.id === params.item.id);
  if (exists) {
    state.bookmarks = state.bookmarks.filter((b) => b.item.id !== params.item.id);
    saveStore(state);
    return { saved: false, bookmarks: state.bookmarks };
  }
  const entry: BookmarkedStory = {
    id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    briefingId: params.briefingId,
    briefingDate: params.briefingDate,
    item: params.item,
    savedAt: new Date().toISOString(),
  };
  state.bookmarks = [entry, ...state.bookmarks];
  saveStore(state);
  return { saved: true, bookmarks: state.bookmarks };
}

export function getNextEditionNumber(): number {
  const state = loadStore();
  const maxEdition = state.briefings.reduce((max, b) => Math.max(max, b.editionNumber), 140);
  return maxEdition + 1;
}
