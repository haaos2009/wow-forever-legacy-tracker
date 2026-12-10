import { supabase } from '../lib/supabase';
import type { CharacterBuildPreset } from './useLegacyStore';
import type { ChallengeCategory, RouteStrategy } from '../domain/types';

export interface CloudProgressPayload {
  completedChallengeIds: string[];
  targetPoints: number;
  allowAlts: boolean;
  allowedCategories: ChallengeCategory[];
  routeStrategy: RouteStrategy;
}

export interface LoadedCloudState {
  progress: CloudProgressPayload | null;
  builds: CharacterBuildPreset[];
}

export async function getCurrentUserEmail(): Promise<string | null> {
  if (!supabase) {
    return null;
  }
  const { data } = await supabase.auth.getUser();
  return data.user?.email ?? null;
}

export async function getCurrentUserId(): Promise<string | null> {
  if (!supabase) {
    return null;
  }
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export async function signInWithEmail(email: string): Promise<{ error: string | null }> {
  if (!supabase) {
    return { error: 'Supabase is not configured in .env.local' };
  }

  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim(),
    options: {
      emailRedirectTo: window.location.origin,
    },
  });

  return { error: error ? error.message : null };
}

export async function signOutUser(): Promise<void> {
  if (!supabase) {
    return;
  }
  await supabase.auth.signOut();
}

export async function loadCloudState(): Promise<{
  data: LoadedCloudState | null;
  error: string | null;
}> {
  if (!supabase) {
    return { data: null, error: 'Supabase is not configured' };
  }

  const userId = await getCurrentUserId();
  if (!userId) {
    return { data: null, error: 'Sign in first to load cloud progress' };
  }

  const { data: progressRow, error: progressError } = await supabase
    .from('user_progress')
    .select(
      'completed_challenge_ids, target_points, allow_alts, allowed_categories, route_strategy'
    )
    .eq('user_id', userId)
    .maybeSingle();

  if (progressError) {
    return { data: null, error: progressError.message };
  }

  const { data: buildRows, error: buildsError } = await supabase
    .from('character_builds')
    .select('id, name, professions, adventure, resourcefulness')
    .eq('user_id', userId)
    .order('created_at', { ascending: true });

  if (buildsError) {
    return { data: null, error: buildsError.message };
  }

  const progress: CloudProgressPayload | null = progressRow
    ? {
        completedChallengeIds: progressRow.completed_challenge_ids ?? [],
        targetPoints: progressRow.target_points ?? 16,
        allowAlts: Boolean(progressRow.allow_alts),
        allowedCategories: (progressRow.allowed_categories ??
          []) as ChallengeCategory[],
        routeStrategy: (progressRow.route_strategy ??
          'fastest') as RouteStrategy,
      }
    : null;

  const builds: CharacterBuildPreset[] = (buildRows ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    allocations: {
      Professions: row.professions ?? 0,
      Adventure: row.adventure ?? 0,
      Resourcefulness: row.resourcefulness ?? 0,
    },
  }));

  return {
    data: { progress, builds },
    error: null,
  };
}

export async function saveCloudState(
  progress: CloudProgressPayload,
  builds: CharacterBuildPreset[]
): Promise<{ error: string | null }> {
  if (!supabase) {
    return { error: 'Supabase is not configured' };
  }

  const userId = await getCurrentUserId();
  if (!userId) {
    return { error: 'Sign in first to save progress to cloud' };
  }

  const { error: progressError } = await supabase.from('user_progress').upsert(
    {
      user_id: userId,
      completed_challenge_ids: progress.completedChallengeIds,
      target_points: progress.targetPoints,
      allow_alts: progress.allowAlts,
      allowed_categories: progress.allowedCategories,
      route_strategy: progress.routeStrategy,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id' }
  );

  if (progressError) {
    return { error: progressError.message };
  }

  const { error: deleteError } = await supabase
    .from('character_builds')
    .delete()
    .eq('user_id', userId);

  if (deleteError) {
    return { error: deleteError.message };
  }

  if (builds.length > 0) {
    const rowsToInsert = builds.map((build) => ({
      user_id: userId,
      name: build.name,
      professions: build.allocations.Professions,
      adventure: build.allocations.Adventure,
      resourcefulness: build.allocations.Resourcefulness,
      updated_at: new Date().toISOString(),
    }));

    const { error: insertError } = await supabase
      .from('character_builds')
      .insert(rowsToInsert);

    if (insertError) {
      return { error: insertError.message };
    }
  }

  return { error: null };
}