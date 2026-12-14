import 'server-only';

import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export type UserRole = 'admin' | 'agent';

export interface SessionProfile {
  id: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  is_super_admin: boolean;
  organization_id: string | null;
  must_change_password: boolean;
  email: string | null;
}

/**
 * The signed-in user's profile, or null. Memoized per request with React
 * cache(): the layout, its generateMetadata and the page each need it, and
 * without this every page view paid for the same auth round trip + profile
 * read three times over. Still verified with getUser() (a call to Supabase
 * Auth), never trusted from the cookie alone.
 */
export const getSessionProfile = cache(async (): Promise<SessionProfile | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select(
      'id, full_name, role, is_active, is_super_admin, organization_id, must_change_password',
    )
    .eq('id', user.id)
    .single();
  if (!profile) return null;

  return {
    ...(profile as Omit<SessionProfile, 'email'>),
    email: user.email ?? null,
  };
});

/**
 * Require an authenticated, active user. Redirects to /login otherwise.
 * Returns the user's profile — including org + super-admin — for downstream
 * authorization. RLS is the backstop; these checks are the first layer.
 */
export async function requireUser(): Promise<SessionProfile> {
  const profile = await getSessionProfile();
  if (!profile || !profile.is_active) redirect('/login');
  return profile;
}

/**
 * Require a specific org role (defense-in-depth alongside RLS). Super admins
 * pass any role check. Redirects to the dashboard if the user lacks the role.
 */
export async function requireRole(role: UserRole): Promise<SessionProfile> {
  const profile = await requireUser();
  if (!profile.is_super_admin && profile.role !== role) redirect('/dashboard');
  return profile;
}

/** Require a platform super admin. Redirects non-super-admins to the dashboard. */
export async function requireSuperAdmin(): Promise<SessionProfile> {
  const profile = await requireUser();
  if (!profile.is_super_admin) redirect('/dashboard');
  return profile;
}
