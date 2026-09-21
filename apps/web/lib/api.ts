import type {
  GamePublic,
  SubmittedDecision,
  DesignsResponse,
  CreateGameResponse,
  SubmitDesignResponse,
  TeamVotes,
  VoteResponse,
} from "@design-dash/shared";

// fetch does not add Next.js's basePath automatically. Keep this prefix when
// served through opendoorengineering.org's /games/design-dash rewrite as well.
const API_BASE_PATH = "/games/design-dash";
const CONNECTION_ERROR = "Could not reach the game server. Please try again.";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE_PATH}${path}`, {
      ...init,
      cache: "no-store",
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new Error(CONNECTION_ERROR);
  }
  // A proxy/tunnel outage can return HTML or plain text instead of API JSON.
  const data = await res.json().catch(() => {
    throw new Error(CONNECTION_ERROR);
  });
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

export function createGame() {
  return request<CreateGameResponse>("/api/games", {
    method: "POST",
    body: JSON.stringify({}),
  });
}

export function getGame(code: string) {
  return request<GamePublic>(`/api/games/${code}`);
}

export function advanceGame(code: string, adminToken: string) {
  return request<GamePublic>(`/api/games/${code}/advance`, {
    method: "POST",
    body: JSON.stringify({ adminToken }),
  });
}

export function goBackGame(code: string, adminToken: string) {
  return request<GamePublic>(`/api/games/${code}/go-back`, {
    method: "POST",
    body: JSON.stringify({ adminToken }),
  });
}

export function submitDesign(
  code: string,
  caseStudyId: string,
  decisions: SubmittedDecision[],
  teamName?: string
) {
  return request<SubmitDesignResponse>(`/api/games/${code}/submit`, {
    method: "POST",
    body: JSON.stringify({ caseStudyId, decisions, ...(teamName ? { teamName } : {}) }),
  });
}

export function getDesigns(code: string) {
  return request<DesignsResponse>(`/api/games/${code}/designs`);
}

export function submitVote(code: string, voterTeam: string, votes: TeamVotes) {
  return request<VoteResponse>(`/api/games/${code}/vote`, {
    method: "POST",
    body: JSON.stringify({ voterTeam, votes }),
  });
}
