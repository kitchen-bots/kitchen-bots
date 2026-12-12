import { describe, it } from 'node:test';
import assert from 'node:assert';
import { resolveDbConnection } from './db-connection';

describe('resolveDbConnection', () => {
  it('rewrites IPv6-only Supabase direct host to IPv4 pooler while preserving password and params', () => {
    const result = resolveDbConnection(
      'postgresql://postgres:s3cr3t%21Pass@db.thavrhaxomanrpsmfklx.supabase.co:5432/postgres?sslmode=require&application_name=kb'
    );

    assert.strictEqual(result.isRemote, true);
    assert.deepStrictEqual(result.ssl, { rejectUnauthorized: false });
    assert.strictEqual(
      result.connectionString,
      'postgresql://postgres.thavrhaxomanrpsmfklx:s3cr3t%21Pass@aws-0-ap-southeast-1.pooler.supabase.com:5432/postgres?application_name=kb'
    );
  });

  it('keeps existing Supabase pooler URIs intact and strips sslmode', () => {
    const result = resolveDbConnection(
      'postgresql://postgres.thavrhaxomanrpsmfklx:pw@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true&sslmode=verify-full'
    );

    assert.strictEqual(result.isRemote, true);
    assert.deepStrictEqual(result.ssl, { rejectUnauthorized: false });
    assert.strictEqual(
      result.connectionString,
      'postgresql://postgres.thavrhaxomanrpsmfklx:pw@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true'
    );
  });

  it('leaves local PostgreSQL URIs untouched without ssl override', () => {
    const result = resolveDbConnection('postgresql://postgres:postgres@127.0.0.1:5432/kitchen_bots');

    assert.strictEqual(result.isRemote, false);
    assert.strictEqual(result.ssl, undefined);
    assert.strictEqual(result.connectionString, 'postgresql://postgres:postgres@127.0.0.1:5432/kitchen_bots');
  });
});
