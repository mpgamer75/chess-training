import { describe, expect, it } from 'vitest';
import { parseBackup, pickKeys } from '@/lib/client/backup';

describe('sauvegarde de la progression', () => {
  it("n'exporte que les clés de l'app, jamais le code d'accès", () => {
    const out = pickKeys([['ee.progress.v2', '{}'], ['ee.accessCode', 'secret'], ['autre', 'x']]);
    expect(out).toEqual({ 'ee.progress.v2': '{}' });
  });
  it('refuse un fichier qui ne vient pas de l\'app', () => {
    expect(parseBackup('pas du json')).toHaveProperty('error');
    expect(parseBackup('{"app":"autre","v":1,"data":{}}')).toHaveProperty('error');
  });
  it('relit une sauvegarde et ignore les clés étrangères ou secrètes', () => {
    const r = parseBackup(JSON.stringify({ app: 'echiquier-ecole', v: 1, at: '', data: { 'ee.progress.v2': '{"streak":3}', 'ee.accessCode': 'x', evil: 'y', 'ee.n': 5 } }));
    expect(r).toEqual({ data: { 'ee.progress.v2': '{"streak":3}' } });
  });
});
