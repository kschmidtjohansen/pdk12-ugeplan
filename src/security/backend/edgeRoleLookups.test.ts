import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

// En bruger kan have flere roller (40 brugere i produktion, heraf 15 administratorer).
// Et opslag i user_roles på én bruger må derfor aldrig slutte med .single() eller
// .maybeSingle(): med to rækker giver det en fejl eller null, og brugeren behandles
// som om vedkommende ingen eller en forkert rolle har.

const functionsDir = resolve(__dirname, '../../../supabase/functions');

const deployedFunctions = readdirSync(functionsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && !entry.name.startsWith('_'))
  .map((entry) => entry.name)
  .filter((name) => existsSync(resolve(functionsDir, name, 'index.ts')));

/** Returns each `.from('user_roles')` query chain (up to the end of the statement). */
const roleQueryChains = (source: string): string[] => {
  const chains: string[] = [];
  const pattern = /\.from\(\s*['"]user_roles['"]\s*\)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(source)) !== null) {
    const end = source.indexOf(';', match.index);
    chains.push(source.slice(match.index, end === -1 ? undefined : end));
  }
  return chains;
};

describe('edge functions: rolleopslag tåler flere roller', () => {
  it('finder edge functions at tjekke', () => {
    expect(deployedFunctions.length).toBeGreaterThan(10);
  });

  it.each(deployedFunctions)('%s henter alle roller i stedet for én', (name) => {
    const source = readFileSync(resolve(functionsDir, name, 'index.ts'), 'utf8');
    const singleRowRoleLookups = roleQueryChains(source).filter(
      (chain) => /\.eq\(\s*['"]user_id['"]/.test(chain) && /\.(maybeSingle|single)\(\s*\)/.test(chain),
    );
    expect(singleRowRoleLookups).toEqual([]);
  });
});

// auth.admin.listUsers() returnerer kun 50 brugere pr. side, hvis perPage ikke angives
// (220 logins i produktion). Hvert kald skal derfor angive perPage.
describe('edge functions: brugerlister henter alle brugere', () => {
  it.each(deployedFunctions)('%s angiver perPage ved listUsers', (name) => {
    const source = readFileSync(resolve(functionsDir, name, 'index.ts'), 'utf8');
    const calls = source.match(/listUsers\(([^)]*)\)/g) ?? [];
    expect(calls.filter((call) => !/perPage/.test(call))).toEqual([]);
  });
});
