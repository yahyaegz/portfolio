import { useEffect, useState } from 'react';

export interface RepoTelemetry {
  name: string;
  stars: number;
  language: string | null;
  updatedAt: string;
  url: string;
}

const CACHE_KEY = 'yahyaegz_gh_repos_v1';
const CACHE_TTL_MS = 1000 * 60 * 20;

interface CachedPayload {
  ts: number;
  repos: Record<string, RepoTelemetry>;
}

/**
 * Fetches live public repository telemetry for github.com/yahyaegz
 * with sessionStorage caching and silent offline fallback.
 */
export function useGitHubTelemetry(): Record<string, RepoTelemetry> {
  const [repos, setRepos] = useState<Record<string, RepoTelemetry>>({});

  useEffect(() => {
    let cancelled = false;

    try {
      const raw = sessionStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CachedPayload;
        if (Date.now() - parsed.ts < CACHE_TTL_MS && parsed.repos) {
          setRepos(parsed.repos);
          return;
        }
      }
    } catch {
      // Ignore storage errors
    }

    const controller = new AbortController();
    fetch('https://api.github.com/users/yahyaegz/repos?per_page=100&sort=updated', {
      signal: controller.signal,
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((list: Array<Record<string, unknown>> | null) => {
        if (cancelled || !Array.isArray(list)) return;
        const map: Record<string, RepoTelemetry> = {};
        for (const r of list) {
          const name = typeof r.name === 'string' ? r.name : '';
          if (!name) continue;
          map[name.toLowerCase()] = {
            name,
            stars: typeof r.stargazers_count === 'number' ? r.stargazers_count : 0,
            language: typeof r.language === 'string' ? r.language : null,
            updatedAt: typeof r.updated_at === 'string' ? r.updated_at : '',
            url: typeof r.html_url === 'string' ? r.html_url : '',
          };
        }
        setRepos(map);
        try {
          sessionStorage.setItem(CACHE_KEY, JSON.stringify({ ts: Date.now(), repos: map }));
        } catch {
          // Ignore storage quota errors
        }
      })
      .catch(() => {
        // Silent fallback if offline or API rate-limited
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  return repos;
}
