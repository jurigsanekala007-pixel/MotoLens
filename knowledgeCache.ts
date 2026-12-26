import fs from 'fs';
import path from 'path';
import type { KnowledgeDocument, SourceProvenance } from './src/types/motolens.ts';

export interface KnowledgeCachePayload {
  query: string;
  vehicleModel: string;
  retrievedAt: string;
  summary: string;
  candidates: SourceProvenance[];
  internalMatches: KnowledgeDocument[];
  disclaimer: string;
}

interface CacheEntry {
  key: string;
  expiresAt: number;
  payload: KnowledgeCachePayload;
}

const DEFAULT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const MAX_ENTRIES = 200;

export function buildKnowledgeCacheKey(vehicleModel: string, query: string): string {
  const m = vehicleModel.trim().toLowerCase().replace(/\s+/g, ' ');
  const q = query.trim().toLowerCase().replace(/\s+/g, ' ');
  return `${m}::${q}`;
}

export class KnowledgeFileCache {
  private filePath: string;
  private entries = new Map<string, CacheEntry>();
  private loaded = false;

  constructor(filePath: string) {
    this.filePath = filePath;
  }

  private ensureLoaded(): void {
    if (this.loaded) return;
    this.loaded = true;
    try {
      if (!fs.existsSync(this.filePath)) return;
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw) as CacheEntry[];
      if (!Array.isArray(parsed)) return;
      const now = Date.now();
      for (const item of parsed) {
        if (item && typeof item.key === 'string' && typeof item.expiresAt === 'number' && item.expiresAt > now) {
          this.entries.set(item.key, item);
        }
      }
    } catch {
      this.entries.clear();
    }
  }

  private persist(): void {
    try {
      const dir = path.dirname(this.filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      const list = Array.from(this.entries.values());
      fs.writeFileSync(this.filePath, JSON.stringify(list, null, 2), 'utf-8');
    } catch {
      // Non-fatal: cache write failure should never break API responses
    }
  }

  get(vehicleModel: string, query: string): KnowledgeCachePayload | null {
    this.ensureLoaded();
    const key = buildKnowledgeCacheKey(vehicleModel, query);
    const entry = this.entries.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.entries.delete(key);
      this.persist();
      return null;
    }
    return entry.payload;
  }

  set(vehicleModel: string, query: string, payload: KnowledgeCachePayload, ttlMs = DEFAULT_TTL_MS): void {
    this.ensureLoaded();
    const key = buildKnowledgeCacheKey(vehicleModel, query);
    // Refresh insertion order
    this.entries.delete(key);
    this.entries.set(key, {
      key,
      expiresAt: Date.now() + ttlMs,
      payload,
    });
    while (this.entries.size > MAX_ENTRIES) {
      const oldestKey = this.entries.keys().next().value;
      if (!oldestKey) break;
      this.entries.delete(oldestKey);
    }
    this.persist();
  }
}
