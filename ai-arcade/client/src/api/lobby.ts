// ============================================================
//  大厅 API
//  ============================================================

import client from './client';
import type { GameSummary, Tag } from '../../../shared/types';

export async function fetchTags(): Promise<Tag[]> {
  const res = await client.get<Tag[]>('/lobby/tags');
  return res.data;
}

export async function fetchGames(params?: {
  search?: string;
  tagId?: number;
}): Promise<GameSummary[]> {
  const res = await client.get<GameSummary[]>('/lobby/games', { params });
  return res.data;
}