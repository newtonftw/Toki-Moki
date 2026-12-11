export type NavSection =
  | "dashboard"
  | "chat"
  | "council"
  | "teams"
  | "tasks"
  | "projects"
  | "connections"
  | "usage"
  | "members"
  | "settings";

export type WorkspaceType = "personal" | "team" | "client";

export type AccessSource = "platform" | "personal_byok" | "team_byok";

export type ProviderId = "openai" | "anthropic" | "google" | "mistral" | "groq";

export type ConnectionHealth = "valid" | "rate_limited" | "quota_exhausted" | "disabled";

export type CreditLifecycleStep =
  | "idle"
  | "request"
  | "estimate"
  | "reserve"
  | "execute"
  | "settle"
  | "release"
  | "display";

export interface ModelSpec {
  id: string;
  modelRef: string;
  provider: ProviderId;
  providerName: string;
  name: string;
  contextWindow: string;
  creditCostPer1k: number;
  byokRateInrPer1k: number;
  capabilities: string[];
  platformEligible: boolean;
  retentionNote: string;
}

export interface ProviderConnection {
  id: string;
  workspaceId: string;
  ownerScope: WorkspaceType;
  provider: ProviderId;
  providerName: string;
  label: string;
  maskedSuffix: string;
  status: ConnectionHealth;
  lastValidatedAt: string;
  defaultModelId: string;
  allowedModelIds: string[];
  monthlySpendCapInr?: number;
  currentMonthSpendInr: number;
}

export interface FallbackPolicy {
  workspaceId: string;
  autoFallbackSamePayer: boolean;
  autoFallbackCrossPayer: boolean; // Always false by default (Section 6)
  allowedSources: AccessSource[];
  allowedModelRefs: string[];
  maxExtraSpendPerTaskInr: number;
  maxExtraSpendPerPeriodInr: number;
  maxAttempts: number;
  requireConfirmationOnPayerChange: boolean;
}

export interface LimitPolicy {
  workspaceId: string;
  platformCreditAllowance: number;
  maxInputTokens: number;
  maxOutputTokens: number;
  maxConcurrentTasks: number;
  dailyPlatformCreditsCap: number;
  teamMonthlyBudgetInr: number;
  hardStopOnBudget: boolean;
  taskMaxCalls: number;
  allowedModelRefs: string[];
}

export interface Workspace {
  id: string;
  name: string;
  type: WorkspaceType;
  organisationName?: string;
  planName: "Free" | "Pro" | "Team" | "Business";
  role: "Owner" | "Admin" | "Member";
  badgeLabel: string;
  environmentNote: string;
  platformCreditsTotal: number;
  platformCreditsRemaining: number;
  windowId: string;
  nextRefreshIso: string;
  savedPrompts: string[];
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  modelRef?: string;
  modelName?: string;
  providerName?: string;
  accessSource?: AccessSource;
  credentialLabel?: string;
  tokensIn?: number;
  tokensOut?: number;
  creditsUsed?: number;
  estimatedCostInr?: number;
  latencyMs?: number;
  requestId?: string;
  savedToProject?: string;
  sharedWithTeam?: boolean;
}

export interface Conversation {
  id: string;
  workspaceId: string;
  title: string;
  updatedAt: string;
  modelRef: string;
  accessSource: AccessSource;
  messages: ChatMessage[];
}

export interface CreditLedgerEntry {
  id: string;
  workspaceId: string;
  windowId: string;
  action: "reserve" | "debit" | "release" | "adjustment";
  amount: number;
  modelRef: string;
  reference: string;
  timestamp: string;
}

export interface UsageEvent {
  id: string;
  workspaceId: string;
  userName: string;
  provider: ProviderId;
  modelRef: string;
  accessSource: AccessSource;
  tokens: number;
  creditsDeducted: number;
  estimatedCostInr: number;
  latencyMs: number;
  requestId: string;
  status: "succeeded" | "failed" | "fallback_routed";
  timestamp: string;
}

export interface EvaluationScores {
  correctness: number;
  completeness: number;
  clarity: number;
  relevance: number;
  instructionFollowing: number;
}

export interface CouncilCandidate {
  slot: "A" | "B";
  modelRef: string;
  modelName: string;
  providerName: string;
  accessSource: AccessSource;
  status: "idle" | "streaming" | "completed" | "failed" | "timed_out";
  output: string;
  tokens: number;
  creditsUsed: number;
  costInr: number;
  scores: EvaluationScores;
}

export interface CouncilSynthesizerResult {
  modelRef: string;
  modelName: string;
  providerName: string;
  accessSource: AccessSource;
  status: "idle" | "streaming" | "completed" | "timed_out";
  synthesizedAnswer: string;
  betterPrompt: string;
  rationale: string;
  tokens: number;
  creditsUsed: number;
  costInr: number;
}

export type SharePermission = "edit" | "view";

export interface SharedComment {
  id: string;
  author: string;
  initials: string;
  color: string;
  target: string;
  text: string;
  time: string;
  resolved: boolean;
}

export type CouncilDecision = "A" | "B" | "tie" | "judge" | null;

export interface AITeamRole {
  slot: "Model A" | "Model B";
  role: string;
  responsibility: string;
  exampleOutput: string;
  modelRef: string;
  accessSource: AccessSource;
}

export interface AITeam {
  id: string;
  workspaceId: string;
  name: string;
  templateTag: string;
  description: string;
  roles: [AITeamRole, AITeamRole];
}

export type StageStatus = "queued" | "running" | "succeeded" | "failed" | "skipped";

export interface TaskStage {
  id: string;
  title: string;
  role: string;
  modelRef: string;
  accessSource: AccessSource;
  status: StageStatus;
  dependsOn?: string[];
  output: string;
  tokens: number;
  costInr: number;
  creditsUsed: number;
  durationMs: number;
}

export interface MultiAITask {
  id: string;
  workspaceId: string;
  title: string;
  teamName: string;
  prompt: string;
  status: "draft" | "running" | "paused" | "completed" | "cancelled" | "partial_failure";
  createdAt: string;
  estimatedCredits: number;
  estimatedCostInr: number;
  actualCredits: number;
  actualCostInr: number;
  stages: TaskStage[];
  finalSynthesis: string;
  caveats: string[];
}

export interface ProjectItem {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  savedItemsCount: number;
  updatedAt: string;
  pinnedNotes: string[];
}

export interface TeamMember {
  id: string;
  workspaceId: string;
  name: string;
  email: string;
  role: "Owner" | "Admin" | "Member" | "Viewer";
  status: "Active" | "Invited" | "Revoked";
  monthlySpendInr: number;
  memberCapInr: number;
}

export interface AuditLogEntry {
  id: string;
  workspaceId: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  metadata: string;
}

export interface NotificationItem {
  id: string;
  workspaceId: string;
  title: string;
  detail: string;
  kind: "warning" | "info" | "fallback";
  time: string;
  read: boolean;
}

export interface FallbackConsentRequest {
  failedModelRef: string;
  failedSource: AccessSource;
  failureReason: string;
  suggestedModelRef: string;
  suggestedSource: AccessSource;
  suggestedLabel: string;
  estimatedCostInr: number;
  onApprove: () => void;
  onDecline: () => void;
}
