import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const sql = readFileSync('supabase/migrations/20261116135956_5009c658-46a0-4bee-a2bf-eba0c4c3f183.sql', 'utf8');

describe('reviewed nutrition storage rules', () => {
  it('stores favourite foods as an empty-default array', () => {
    expect(sql).toMatch(/favourite_foods text\[\] NOT NULL DEFAULT '\{\}'::text\[\]/);
  });
  it('stores disliked foods as an empty-default array', () => {
    expect(sql).toMatch(/disliked_foods text\[\] NOT NULL DEFAULT '\{\}'::text\[\]/);
  });
  it('retains plan history when preferences are deleted', () => {
    expect(sql).toMatch(/preference_id uuid REFERENCES public\.nutrition_preferences\(id\) ON DELETE SET NULL/);
  });
  it('cascades account deletion to both nutrition tables', () => {
    expect(sql.match(/REFERENCES auth\.users\(id\) ON DELETE CASCADE/g)).toHaveLength(2);
  });
  it('grants authenticated users only read and delete access to plans', () => {
    const grants = [...sql.matchAll(/GRANT (.*?) ON public\.nutrition_plans TO authenticated;/g)].map(match => match[1]);
    expect(grants).toEqual(['SELECT, DELETE']);
    const actions = [...sql.matchAll(/CREATE POLICY \w+ ON public\.nutrition_plans\s+FOR (\w+) TO authenticated/g)].map(match => match[1]);
    expect(actions.sort()).toEqual(['DELETE', 'SELECT']);
  });
  it('restricts each preference operation to its owner', () => {
    for (const action of ['SELECT', 'INSERT', 'UPDATE', 'DELETE']) {
      const policy = sql.match(new RegExp(`CREATE POLICY nutrition_preferences_owner_${action.toLowerCase()}[\\s\\S]*?;`))?.[0];
      expect(policy).toContain(`FOR ${action} TO authenticated`);
      expect(policy).toContain('auth.uid() = user_id');
      if (action === 'UPDATE') expect(policy).toContain('WITH CHECK (auth.uid() = user_id)');
    }
  });
  it('reuses the timestamp function without replacing any function', () => {
    expect(sql.match(/EXECUTE FUNCTION public\.update_updated_at_column\(\)/g)).toHaveLength(2);
    expect(sql).not.toMatch(/CREATE\s+(OR REPLACE\s+)?FUNCTION/i);
  });
  it('creates only the approved tables and alters only their RLS settings', () => {
    expect([...sql.matchAll(/CREATE TABLE public\.(\w+)/g)].map(match => match[1]).sort()).toEqual(['nutrition_plans', 'nutrition_preferences']);
    expect([...sql.matchAll(/ALTER TABLE public\.(\w+) (.*?);/g)].map(match => [match[1], match[2]]).sort()).toEqual([
      ['nutrition_plans', 'ENABLE ROW LEVEL SECURITY'],
      ['nutrition_preferences', 'ENABLE ROW LEVEL SECURITY'],
    ]);
    expect(sql).not.toMatch(/\b(DROP|TRUNCATE|CREATE OR REPLACE)\b/i);
  });
});