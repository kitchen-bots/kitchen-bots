const SUPABASE_DIRECT_HOST_RE = /^db\.([a-z0-9-]+)\.supabase\.co$/i;
const DEFAULT_SUPABASE_POOLER_HOST = 'aws-0-ap-southeast-1.pooler.supabase.com';

export interface ResolvedDbConnection {
  connectionString: string;
  ssl: { rejectUnauthorized: false } | undefined;
  isRemote: boolean;
}

/**
 * Normalizes a PostgreSQL connection string for serverless (IPv4-only) runtimes.
 * Rewrites IPv6-only Supabase direct hosts (`db.<ref>.supabase.co`) to the
 * IPv4-capable Supabase Session Pooler while preserving credentials, and strips
 * `sslmode` when `ssl: { rejectUnauthorized: false }` is supplied to `pg`.
 */
export function resolveDbConnection(rawUri: string): ResolvedDbConnection {
  let normalizedUri = rawUri.trim();
  const isRemote =
    normalizedUri.includes('supabase.com') ||
    normalizedUri.includes('supabase.co') ||
    normalizedUri.includes('pooler') ||
    normalizedUri.includes('sslmode=');

  try {
    const parsed = new URL(normalizedUri);
    const directMatch = parsed.hostname.match(SUPABASE_DIRECT_HOST_RE);

    if (directMatch) {
      const projectRef = directMatch[1];
      parsed.hostname = process.env.SUPABASE_POOLER_HOST || DEFAULT_SUPABASE_POOLER_HOST;
      if (!parsed.port) {
        parsed.port = '5432';
      }
      const baseUser = parsed.username || 'postgres';
      if (!baseUser.endsWith(`.${projectRef}`)) {
        parsed.username = `${baseUser}.${projectRef}`;
      }
    }

    if (isRemote) {
      parsed.searchParams.delete('sslmode');
    }

    normalizedUri = parsed.toString();
  } catch {
    if (isRemote) {
      normalizedUri = normalizedUri
        .replace(/([?&])sslmode=[^&]+(&|$)/, '$1')
        .replace(/[?&]$/, '');
    }
  }

  return {
    connectionString: normalizedUri,
    ssl: isRemote ? { rejectUnauthorized: false } : undefined,
    isRemote,
  };
}
