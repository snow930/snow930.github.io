import { SITE } from '../config/site';
import { CURATED_PROJECTS, type CuratedProject } from '../data/projects';

export interface GitHubRepoMeta {
  name: string;
  description: string | null;
  html_url: string;
  homepage: string | null;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  topics: string[];
  updated_at: string;
  pushed_at: string;
  fork: boolean;
  archived: boolean;
}

export interface EnrichedProject extends CuratedProject {
  stars: number;
  forks: number;
  language: string;
  updatedAt?: string;
  repoUrl?: string;
  homepageUrl?: string;
}

export interface DiscussionItem {
  number: number;
  title: string;
  url: string;
  createdAt: string;
  updatedAt: string;
  categoryName: string;
  authorLogin: string;
  commentCount: number;
  upvoteCount: number;
  excerpt: string;
}

let cachedRepos: GitHubRepoMeta[] | null = null;
let cachedDiscussions: DiscussionItem[] | null = null;

function getAuthHeaders(): Record<string, string> {
  const token = process.env.GITHUB_TOKEN;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'snow930-tech-portal-builder',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export async function fetchOwnerPublicRepos(): Promise<GitHubRepoMeta[]> {
  if (cachedRepos !== null) return cachedRepos;
  try {
    const res = await fetch(
      `https://api.github.com/users/${SITE.githubUser}/repos?per_page=100&type=owner&sort=updated`,
      { headers: getAuthHeaders() }
    );
    if (!res.ok) {
      cachedRepos = [];
      return cachedRepos;
    }
    const data = (await res.json()) as GitHubRepoMeta[];
    cachedRepos = Array.isArray(data) ? data : [];
    return cachedRepos;
  } catch {
    cachedRepos = [];
    return cachedRepos;
  }
}

export async function getEnrichedCuratedProjects(): Promise<EnrichedProject[]> {
  const repos = await fetchOwnerPublicRepos();
  const repoMap = new Map(repos.map((r) => [r.name.toLowerCase(), r]));

  return CURATED_PROJECTS.map((project) => {
    const live = project.repo ? repoMap.get(project.repo.toLowerCase()) : undefined;
    return {
      ...project,
      stars: live?.stargazers_count ?? 0,
      forks: live?.forks_count ?? 0,
      language: live?.language ?? project.fallbackLanguage ?? 'Code',
      updatedAt: live?.pushed_at ?? live?.updated_at,
      repoUrl:
        live?.html_url ??
        (project.repo ? `https://github.com/${SITE.githubUser}/${project.repo}` : undefined),
      homepageUrl: live?.homepage || project.docsUrl,
    };
  });
}

export async function getOriginalPublicRepos(): Promise<GitHubRepoMeta[]> {
  const repos = await fetchOwnerPublicRepos();
  const curatedSet = new Set(
    CURATED_PROJECTS.map((p) => p.repo?.toLowerCase()).filter(Boolean)
  );
  return repos
    .filter((r) => !r.fork && !r.archived && r.name.toLowerCase() !== SITE.githubUser.toLowerCase())
    .filter((r) => !curatedSet.has(r.name.toLowerCase()))
    .sort((a, b) => new Date(b.pushed_at).getTime() - new Date(a.pushed_at).getTime());
}

async function fetchRepoDiscussions(
  repoFullName: string,
  limit: number,
  categoryPrefix?: string
): Promise<DiscussionItem[]> {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return [];

  const [owner, name] = repoFullName.split('/');
  const query = `
    query($owner: String!, $name: String!, $limit: Int!) {
      repository(owner: $owner, name: $name) {
        discussions(first: $limit, orderBy: { field: UPDATED_AT, direction: DESC }) {
          nodes {
            number
            title
            url
            createdAt
            updatedAt
            bodyText
            upvoteCount
            category { name }
            author { login }
            comments { totalCount }
          }
        }
      }
    }
  `;

  try {
    const res = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: {
        ...getAuthHeaders(),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query, variables: { owner, name, limit } }),
    });
    if (!res.ok) return [];

    const json = (await res.json()) as {
      data?: {
        repository?: {
          discussions?: {
            nodes?: Array<{
              number: number;
              title: string;
              url: string;
              createdAt: string;
              updatedAt: string;
              bodyText: string;
              upvoteCount: number;
              category?: { name: string };
              author?: { login: string };
              comments?: { totalCount: number };
            }>;
          };
        };
      };
    };

    const nodes = json.data?.repository?.discussions?.nodes ?? [];
    return nodes.map((d) => {
      const rawCategory = d.category?.name ?? '综合讨论';
      return {
        number: d.number,
        title: d.title,
        url: d.url,
        createdAt: d.createdAt,
        updatedAt: d.updatedAt,
        categoryName: categoryPrefix ? `${categoryPrefix} · ${rawCategory}` : rawCategory,
        authorLogin: d.author?.login ?? 'community',
        commentCount: d.comments?.totalCount ?? 0,
        upvoteCount: d.upvoteCount ?? 0,
        excerpt: (d.bodyText || '').replace(/\s+/g, ' ').trim().slice(0, 140),
      };
    });
  } catch {
    return [];
  }
}

export async function fetchPortalDiscussions(limit = 12): Promise<DiscussionItem[]> {
  if (cachedDiscussions !== null) return cachedDiscussions;
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    cachedDiscussions = [];
    return cachedDiscussions;
  }

  const [snowmodItems, portalItems] = await Promise.all([
    fetchRepoDiscussions(SITE.snowmodRepo, limit, 'X99'),
    fetchRepoDiscussions(SITE.portalRepo, limit),
  ]);

  cachedDiscussions = [...snowmodItems, ...portalItems]
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
    .slice(0, limit);
  return cachedDiscussions;
}

export function formatDateCN(dateInput: Date | string | undefined): string {
  if (!dateInput) return '';
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate()
  ).padStart(2, '0')}`;
}
