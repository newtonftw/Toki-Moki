import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  INITIAL_AI_TEAMS,
  INITIAL_AUDIT_LOGS,
  INITIAL_CONNECTIONS,
  INITIAL_CONVERSATIONS,
  INITIAL_FALLBACK_POLICIES,
  INITIAL_LEDGER,
  INITIAL_LIMIT_POLICIES,
  INITIAL_MEMBERS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROJECTS,
  INITIAL_TASKS,
  INITIAL_USAGE_EVENTS,
  INITIAL_WORKSPACES,
  MODEL_CATALOG,
} from "../data/seedData";
import type {
  AccessSource,
  AITeam,
  AuditLogEntry,
  ConnectionHealth,
  Conversation,
  CreditLedgerEntry,
  FallbackConsentRequest,
  FallbackPolicy,
  LimitPolicy,
  ModelSpec,
  MultiAITask,
  NavSection,
  NotificationItem,
  ProjectItem,
  ProviderConnection,
  ProviderId,
  TeamMember,
  UsageEvent,
  Workspace,
} from "../types/workspace";
import { nowTimeLabel } from "../utils/format";

interface WorkspaceContextValue {
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  workspaces: Workspace[];
  activeWorkspace: Workspace;
  switchWorkspace: (workspaceId: string) => void;
  createWorkspace: (name: string, type: "personal" | "team" | "client", orgName?: string) => void;

  models: ModelSpec[];
  permittedModels: ModelSpec[];
  selectedModelRef: string;
  setSelectedModelRef: (modelRef: string) => void;
  selectedAccessSource: AccessSource;
  setSelectedAccessSource: (src: AccessSource) => void;

  connections: ProviderConnection[];
  addConnection: (input: {
    provider: ProviderId;
    label: string;
    rawKey: string;
    ownerScope: "personal" | "team" | "client";
    monthlySpendCapInr?: number;
  }) => { ok: boolean; status: ConnectionHealth; message: string };
  toggleConnectionHealth: (id: string, health: ConnectionHealth) => void;
  removeConnection: (id: string) => void;

  conversations: Conversation[];
  activeConversationId: string;
  setActiveConversationId: (id: string) => void;
  createNewConversation: (initialPrompt?: string) => string;
  appendMessagePair: (params: {
    conversationId: string;
    userText: string;
    assistantText: string;
    modelRef: string;
    accessSource: AccessSource;
    tokensIn: number;
    tokensOut: number;
    creditsUsed: number;
    estimatedCostInr: number;
    latencyMs: number;
  }) => void;
  saveMessageToProject: (conversationId: string, messageId: string, projectName: string) => void;
  toggleShareMessage: (conversationId: string, messageId: string) => void;

  ledger: CreditLedgerEntry[];
  usageEvents: UsageEvent[];
  recordCreditLifecycle: (params: {
    modelRef: string;
    accessSource: AccessSource;
    reservedCredits: number;
    actualCredits: number;
    tokens: number;
    estimatedCostInr: number;
    latencyMs: number;
    status?: "succeeded" | "failed" | "fallback_routed";
    reference: string;
  }) => void;
  resetSixHourWindow: () => void;

  aiTeams: AITeam[];
  selectedTeamId: string;
  setSelectedTeamId: (teamId: string) => void;
  updateTeamRoleModel: (teamId: string, roleIndex: 0 | 1, modelRef: string, accessSource: AccessSource) => void;
  createTwoModelTeam: (input: {
    name: string;
    description: string;
    modelARef: string;
    sourceA: AccessSource;
    roleA: string;
    modelBRef: string;
    sourceB: AccessSource;
    roleB: string;
  }) => void;

  tasks: MultiAITask[];
  addOrUpdateTask: (task: MultiAITask) => void;

  projects: ProjectItem[];
  createProject: (name: string, description: string) => void;

  members: TeamMember[];
  inviteMember: (name: string, email: string, role: TeamMember["role"], capInr: number) => void;
  revokeMember: (memberId: string) => void;

  auditLogs: AuditLogEntry[];
  addAuditLog: (action: string, target: string, metadata: string) => void;

  notifications: NotificationItem[];
  markAllNotificationsRead: () => void;
  pushNotification: (title: string, detail: string, kind: NotificationItem["kind"]) => void;

  fallbackPolicy: FallbackPolicy;
  updateFallbackPolicy: (patch: Partial<FallbackPolicy>) => void;

  limitPolicy: LimitPolicy;
  updateLimitPolicy: (patch: Partial<LimitPolicy>) => void;

  consentRequest: FallbackConsentRequest | null;
  setConsentRequest: (req: FallbackConsentRequest | null) => void;

  councilSeedPrompt: string;
  setCouncilSeedPrompt: (prompt: string) => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const [activeNav, setActiveNav] = useState<NavSection>("dashboard");
  const [workspaces, setWorkspaces] = useState<Workspace[]>(INITIAL_WORKSPACES);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string>("ws-personal");
  const [selectedTeamId, setSelectedTeamId] = useState<string>("team-research");
  const [selectedModelRef, setSelectedModelRef] = useState<string>("anthropic:claude-sonnet-4");
  const [selectedAccessSource, setSelectedAccessSource] = useState<AccessSource>("platform");

  const [allConnections, setAllConnections] = useState<ProviderConnection[]>(INITIAL_CONNECTIONS);
  const [allConversations, setAllConversations] = useState<Conversation[]>(INITIAL_CONVERSATIONS);
  const [activeConversationId, setActiveConversationId] = useState<string>("conv-1");
  const [allLedger, setAllLedger] = useState<CreditLedgerEntry[]>(INITIAL_LEDGER);
  const [allUsageEvents, setAllUsageEvents] = useState<UsageEvent[]>(INITIAL_USAGE_EVENTS);
  const [allTeams, setAllTeams] = useState<AITeam[]>(INITIAL_AI_TEAMS);
  const [allTasks, setAllTasks] = useState<MultiAITask[]>(INITIAL_TASKS);
  const [allProjects, setAllProjects] = useState<ProjectItem[]>(INITIAL_PROJECTS);
  const [allMembers, setAllMembers] = useState<TeamMember[]>(INITIAL_MEMBERS);
  const [allAuditLogs, setAllAuditLogs] = useState<AuditLogEntry[]>(INITIAL_AUDIT_LOGS);
  const [allNotifications, setAllNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [fallbackPolicies, setFallbackPolicies] = useState(INITIAL_FALLBACK_POLICIES);
  const [limitPolicies, setLimitPolicies] = useState(INITIAL_LIMIT_POLICIES);
  const [consentRequest, setConsentRequest] = useState<FallbackConsentRequest | null>(null);
  const [councilSeedPrompt, setCouncilSeedPrompt] = useState<string>(
    "Compare PostgreSQL append-only credit ledgers vs Redis atomic counters for a 6-hour AI allowance.",
  );

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0],
    [workspaces, activeWorkspaceId],
  );

  const limitPolicy = limitPolicies[activeWorkspace.id] ?? INITIAL_LIMIT_POLICIES["ws-personal"];
  const fallbackPolicy = fallbackPolicies[activeWorkspace.id] ?? INITIAL_FALLBACK_POLICIES["ws-personal"];

  const connections = useMemo(
    () => allConnections.filter((c) => c.workspaceId === activeWorkspace.id),
    [allConnections, activeWorkspace.id],
  );

  const permittedModels = useMemo(
    () => MODEL_CATALOG.filter((m) => limitPolicy.allowedModelRefs.includes(m.modelRef)),
    [limitPolicy],
  );

  const conversations = useMemo(
    () => allConversations.filter((c) => c.workspaceId === activeWorkspace.id),
    [allConversations, activeWorkspace.id],
  );

  const ledger = useMemo(
    () => allLedger.filter((l) => l.workspaceId === activeWorkspace.id),
    [allLedger, activeWorkspace.id],
  );

  const usageEvents = useMemo(
    () => allUsageEvents.filter((u) => u.workspaceId === activeWorkspace.id),
    [allUsageEvents, activeWorkspace.id],
  );

  const aiTeams = useMemo(
    () => allTeams.filter((t) => t.workspaceId === activeWorkspace.id),
    [allTeams, activeWorkspace.id],
  );

  const tasks = useMemo(
    () => allTasks.filter((t) => t.workspaceId === activeWorkspace.id),
    [allTasks, activeWorkspace.id],
  );

  const projects = useMemo(
    () => allProjects.filter((p) => p.workspaceId === activeWorkspace.id),
    [allProjects, activeWorkspace.id],
  );

  const members = useMemo(
    () => allMembers.filter((m) => m.workspaceId === activeWorkspace.id),
    [allMembers, activeWorkspace.id],
  );

  const auditLogs = useMemo(
    () => allAuditLogs.filter((a) => a.workspaceId === activeWorkspace.id),
    [allAuditLogs, activeWorkspace.id],
  );

  const notifications = useMemo(
    () => allNotifications.filter((n) => n.workspaceId === activeWorkspace.id),
    [allNotifications, activeWorkspace.id],
  );

  function addAuditLog(action: string, target: string, metadata: string) {
    setAllAuditLogs((prev) => [
      {
        id: `aud-${Date.now()}`,
        workspaceId: activeWorkspace.id,
        actor: "Indrajeet Kumar",
        action,
        target,
        timestamp: nowTimeLabel(),
        metadata,
      },
      ...prev,
    ]);
  }

  function pushNotification(title: string, detail: string, kind: NotificationItem["kind"]) {
    setAllNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        workspaceId: activeWorkspace.id,
        title,
        detail,
        kind,
        time: "Just now",
        read: false,
      },
      ...prev,
    ]);
  }

  function switchWorkspace(workspaceId: string) {
    setActiveWorkspaceId(workspaceId);
    const nextWs = workspaces.find((w) => w.id === workspaceId);
    const nextLimit = limitPolicies[workspaceId] ?? INITIAL_LIMIT_POLICIES["ws-personal"];
    const firstAllowed = nextLimit.allowedModelRefs[0] ?? "openai:gpt-4o-mini";
    setSelectedModelRef(firstAllowed);

    // Enforce workspace boundary: Team/Client workspaces default to team_byok or platform, never leaking personal_byok
    if (nextWs?.type === "client") {
      setSelectedAccessSource("team_byok");
    } else if (nextWs?.type === "team") {
      setSelectedAccessSource("team_byok");
      if (!["dashboard", "usage", "members", "settings"].includes(activeNav)) {
        setActiveNav("dashboard");
      }
    } else {
      setSelectedAccessSource("platform");
    }

    const firstConv = allConversations.find((c) => c.workspaceId === workspaceId);
    if (firstConv) {
      setActiveConversationId(firstConv.id);
    } else {
      setActiveConversationId("");
    }
  }

  function createWorkspace(name: string, type: "personal" | "team" | "client", orgName?: string) {
    const id = `ws-${Date.now()}`;
    const sixHoursLater = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString();
    const newWs: Workspace = {
      id,
      name,
      type,
      organisationName: orgName,
      planName: type === "team" ? "Team" : type === "client" ? "Business" : "Free",
      role: "Owner",
      badgeLabel: type === "personal" ? "Personal" : type === "team" ? "Team" : "Client",
      environmentNote:
        type === "personal"
          ? "Isolated personal workspace"
          : type === "team"
            ? "Shared team workspace with admin controls"
            : "Isolated client workspace",
      platformCreditsTotal: 100,
      platformCreditsRemaining: 100,
      windowId: "win-2026-12-12-00",
      nextRefreshIso: sixHoursLater,
      savedPrompts: [],
    };
    setWorkspaces((prev) => [...prev, newWs]);
    setFallbackPolicies((prev) => ({
      ...prev,
      [id]: { ...INITIAL_FALLBACK_POLICIES["ws-personal"], workspaceId: id },
    }));
    setLimitPolicies((prev) => ({
      ...prev,
      [id]: { ...INITIAL_LIMIT_POLICIES["ws-personal"], workspaceId: id, platformCreditAllowance: 100 },
    }));
    setAllLedger((prev) => [
      {
        id: `led-${Date.now()}`,
        workspaceId: id,
        windowId: "win-2026-12-12-00",
        action: "adjustment",
        amount: 100,
        modelRef: "system:workspace-init",
        reference: "Initial 6-hour platform allowance",
        timestamp: nowTimeLabel(),
      },
      ...prev,
    ]);
    switchWorkspace(id);
  }

  function addConnection(input: {
    provider: ProviderId;
    label: string;
    rawKey: string;
    ownerScope: "personal" | "team" | "client";
    monthlySpendCapInr?: number;
  }) {
    const trimmed = input.rawKey.trim();
    if (trimmed.length < 8) {
      return {
        ok: false,
        status: "disabled" as ConnectionHealth,
        message: "Validation failed: key looks malformed. Nothing was stored.",
      };
    }
    const suffix = `${trimmed.slice(0, 4)}...${trimmed.slice(-4)}`;
    const providerModels = MODEL_CATALOG.filter((m) => m.provider === input.provider);
    const providerName = providerModels[0]?.providerName ?? input.provider;
    const isSimulatedExhausted = trimmed.toLowerCase().includes("exhaust");
    const status: ConnectionHealth = isSimulatedExhausted ? "quota_exhausted" : "valid";

    const conn: ProviderConnection = {
      id: `conn-${Date.now()}`,
      workspaceId: activeWorkspace.id,
      ownerScope: input.ownerScope,
      provider: input.provider,
      providerName,
      label: input.label.trim() || `${providerName} Key`,
      maskedSuffix: suffix,
      status,
      lastValidatedAt: `Today, ${nowTimeLabel()}`,
      defaultModelId: providerModels[0]?.id ?? "",
      allowedModelIds: providerModels.map((m) => m.id),
      monthlySpendCapInr: input.monthlySpendCapInr,
      currentMonthSpendInr: 0,
    };
    setAllConnections((prev) => [conn, ...prev]);
    addAuditLog("connection.created", `${conn.label} (${conn.maskedSuffix})`, `scope=${input.ownerScope}; encrypted=kms`);
    return {
      ok: true,
      status,
      message: isSimulatedExhausted
        ? "Connected, but provider returned quota exhausted."
        : "Validated via minimal safe request & encrypted server-side.",
    };
  }

  function toggleConnectionHealth(id: string, health: ConnectionHealth) {
    setAllConnections((prev) =>
      prev.map((c) => (c.id === id ? { ...c, status: health, lastValidatedAt: `Today, ${nowTimeLabel()}` } : c)),
    );
    addAuditLog("connection.status_changed", id, `new_status=${health}`);
  }

  function removeConnection(id: string) {
    const target = allConnections.find((c) => c.id === id);
    setAllConnections((prev) => prev.filter((c) => c.id !== id));
    if (target) {
      addAuditLog("connection.revoked", `${target.label} (${target.maskedSuffix})`, "secret_deleted=true");
    }
  }

  function createNewConversation(initialPrompt?: string): string {
    const id = `conv-${Date.now()}`;
    const conv: Conversation = {
      id,
      workspaceId: activeWorkspace.id,
      title: initialPrompt ? initialPrompt.slice(0, 42) : "New workspace thread",
      updatedAt: "Just now",
      modelRef: selectedModelRef,
      accessSource: selectedAccessSource,
      messages: [],
    };
    setAllConversations((prev) => [conv, ...prev]);
    setActiveConversationId(id);
    return id;
  }

  function appendMessagePair(params: {
    conversationId: string;
    userText: string;
    assistantText: string;
    modelRef: string;
    accessSource: AccessSource;
    tokensIn: number;
    tokensOut: number;
    creditsUsed: number;
    estimatedCostInr: number;
    latencyMs: number;
  }) {
    const modelSpec = MODEL_CATALOG.find((m) => m.modelRef === params.modelRef);
    const ts = nowTimeLabel();
    const reqId = `req_${Math.random().toString(36).slice(2, 8)}`;
    const credLabel =
      params.accessSource === "platform"
        ? "Platform access"
        : params.accessSource === "personal_byok"
          ? "Your API key"
          : "Team-managed key";

    setAllConversations((prev) =>
      prev.map((c) => {
        if (c.id !== params.conversationId) return c;
        const nextTitle =
          c.messages.length === 0 ? params.userText.slice(0, 46) : c.title;
        return {
          ...c,
          title: nextTitle,
          updatedAt: "Just now",
          modelRef: params.modelRef,
          accessSource: params.accessSource,
          messages: [
            ...c.messages,
            {
              id: `msg-u-${Date.now()}`,
              role: "user",
              content: params.userText,
              timestamp: ts,
            },
            {
              id: `msg-a-${Date.now() + 1}`,
              role: "assistant",
              content: params.assistantText,
              timestamp: ts,
              modelRef: params.modelRef,
              modelName: modelSpec?.name ?? params.modelRef,
              providerName: modelSpec?.providerName ?? "Provider",
              accessSource: params.accessSource,
              credentialLabel: credLabel,
              tokensIn: params.tokensIn,
              tokensOut: params.tokensOut,
              creditsUsed: params.creditsUsed,
              estimatedCostInr: params.estimatedCostInr,
              latencyMs: params.latencyMs,
              requestId: reqId,
            },
          ],
        };
      }),
    );
  }

  function saveMessageToProject(conversationId: string, messageId: string, projectName: string) {
    setAllConversations((prev) =>
      prev.map((c) =>
        c.id !== conversationId
          ? c
          : {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId ? { ...m, savedToProject: projectName } : m,
              ),
            },
      ),
    );
    setAllProjects((prev) =>
      prev.map((p) =>
        p.workspaceId === activeWorkspace.id && p.name === projectName
          ? { ...p, savedItemsCount: p.savedItemsCount + 1, updatedAt: "Just now" }
          : p,
      ),
    );
  }

  function toggleShareMessage(conversationId: string, messageId: string) {
    setAllConversations((prev) =>
      prev.map((c) =>
        c.id !== conversationId
          ? c
          : {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId ? { ...m, sharedWithTeam: !m.sharedWithTeam } : m,
              ),
            },
      ),
    );
  }

  function recordCreditLifecycle(params: {
    modelRef: string;
    accessSource: AccessSource;
    reservedCredits: number;
    actualCredits: number;
    tokens: number;
    estimatedCostInr: number;
    latencyMs: number;
    status?: "succeeded" | "failed" | "fallback_routed";
    reference: string;
  }) {
    const ts = nowTimeLabel();
    const reqId = `req_${Math.random().toString(36).slice(2, 8)}`;
    const modelSpec = MODEL_CATALOG.find((m) => m.modelRef === params.modelRef);

    if (params.accessSource === "platform" && params.reservedCredits > 0) {
      const released = Math.max(0, params.reservedCredits - params.actualCredits);
      const newEntries: CreditLedgerEntry[] = [
        {
          id: `led-res-${Date.now()}`,
          workspaceId: activeWorkspace.id,
          windowId: activeWorkspace.windowId,
          action: "reserve",
          amount: -params.reservedCredits,
          modelRef: params.modelRef,
          reference: `${reqId} · ${params.reference} (reserved)`,
          timestamp: ts,
        },
      ];
      if (released > 0) {
        newEntries.push({
          id: `led-rel-${Date.now() + 1}`,
          workspaceId: activeWorkspace.id,
          windowId: activeWorkspace.windowId,
          action: "release",
          amount: released,
          modelRef: params.modelRef,
          reference: `${reqId} · unused reservation released`,
          timestamp: ts,
        });
      }
      setAllLedger((prev) => [...newEntries.reverse(), ...prev]);
      setWorkspaces((prev) =>
        prev.map((w) =>
          w.id === activeWorkspace.id
            ? {
                ...w,
                platformCreditsRemaining: Math.max(0, w.platformCreditsRemaining - params.actualCredits),
              }
            : w,
        ),
      );
    } else if (params.accessSource !== "platform" && params.estimatedCostInr > 0) {
      // Update BYOK spend tracker separately from platform credits
      setAllConnections((prev) =>
        prev.map((c) =>
          c.workspaceId === activeWorkspace.id &&
          c.provider === modelSpec?.provider &&
          c.status === "valid"
            ? {
                ...c,
                currentMonthSpendInr: Number(
                  (c.currentMonthSpendInr + params.estimatedCostInr).toFixed(2),
                ),
              }
            : c,
        ),
      );
    }

    setAllUsageEvents((prev) => [
      {
        id: `ue-${Date.now()}`,
        workspaceId: activeWorkspace.id,
        userName: "Indrajeet Kumar",
        provider: modelSpec?.provider ?? "openai",
        modelRef: params.modelRef,
        accessSource: params.accessSource,
        tokens: params.tokens,
        creditsDeducted: params.accessSource === "platform" ? params.actualCredits : 0,
        estimatedCostInr: params.estimatedCostInr,
        latencyMs: params.latencyMs,
        requestId: reqId,
        status: params.status ?? "succeeded",
        timestamp: ts,
      },
      ...prev,
    ]);
  }

  function resetSixHourWindow() {
    const nextSix = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString();
    setWorkspaces((prev) =>
      prev.map((w) =>
        w.id === activeWorkspace.id
          ? {
              ...w,
              platformCreditsRemaining: w.platformCreditsTotal,
              nextRefreshIso: nextSix,
            }
          : w,
      ),
    );
    setAllLedger((prev) => [
      {
        id: `led-ref-${Date.now()}`,
        workspaceId: activeWorkspace.id,
        windowId: `win-${Date.now()}`,
        action: "adjustment",
        amount: activeWorkspace.platformCreditsTotal,
        modelRef: "system:six-hour-refresh",
        reference: "Simulated 6-hour window refresh",
        timestamp: nowTimeLabel(),
      },
      ...prev,
    ]);
  }

  function updateTeamRoleModel(
    teamId: string,
    roleIndex: 0 | 1,
    modelRef: string,
    accessSource: AccessSource,
  ) {
    setAllTeams((prev) =>
      prev.map((t) => {
        if (t.id !== teamId) return t;
        const nextRoles: [typeof t.roles[0], typeof t.roles[1]] = [
          roleIndex === 0 ? { ...t.roles[0], modelRef, accessSource } : t.roles[0],
          roleIndex === 1 ? { ...t.roles[1], modelRef, accessSource } : t.roles[1],
        ];
        return { ...t, roles: nextRoles };
      }),
    );
  }

  function createTwoModelTeam(input: {
    name: string;
    description: string;
    modelARef: string;
    sourceA: AccessSource;
    roleA: string;
    modelBRef: string;
    sourceB: AccessSource;
    roleB: string;
  }) {
    const id = `team-${Date.now()}`;
    const newTeam: AITeam = {
      id,
      workspaceId: activeWorkspace.id,
      name: input.name,
      templateTag: `2-Model Pair · ${input.roleA} + ${input.roleB}`,
      description: input.description,
      roles: [
        {
          slot: "Model A",
          role: input.roleA,
          responsibility: "Drafts primary output and produces refined final synthesis",
          exampleOutput: "Primary draft & final answer",
          modelRef: input.modelARef,
          accessSource: input.sourceA,
        },
        {
          slot: "Model B",
          role: input.roleB,
          responsibility: "Provides parallel perspective and runs critic/verification pass",
          exampleOutput: "Counter-analysis & review notes",
          modelRef: input.modelBRef,
          accessSource: input.sourceB,
        },
      ],
    };
    setAllTeams((prev) => [newTeam, ...prev]);
    setSelectedTeamId(id);
    addAuditLog("ai_team.created", input.name, `models=${input.modelARef},${input.modelBRef}`);
  }

  function addOrUpdateTask(task: MultiAITask) {
    setAllTasks((prev) => {
      const exists = prev.some((t) => t.id === task.id);
      if (exists) {
        return prev.map((t) => (t.id === task.id ? task : t));
      }
      return [task, ...prev];
    });
  }

  function createProject(name: string, description: string) {
    setAllProjects((prev) => [
      {
        id: `proj-${Date.now()}`,
        workspaceId: activeWorkspace.id,
        name,
        description,
        savedItemsCount: 0,
        updatedAt: "Just now",
        pinnedNotes: ["Created inside " + activeWorkspace.name],
      },
      ...prev,
    ]);
    addAuditLog("project.created", name, `workspace=${activeWorkspace.id}`);
  }

  function inviteMember(name: string, email: string, role: TeamMember["role"], capInr: number) {
    setAllMembers((prev) => [
      ...prev,
      {
        id: `mem-${Date.now()}`,
        workspaceId: activeWorkspace.id,
        name,
        email,
        role,
        status: "Invited",
        monthlySpendInr: 0,
        memberCapInr: capInr,
      },
    ]);
    addAuditLog("member.invited", email, `role=${role}; cap_inr=${capInr}`);
  }

  function revokeMember(memberId: string) {
    const target = allMembers.find((m) => m.id === memberId);
    setAllMembers((prev) =>
      prev.map((m) => (m.id === memberId ? { ...m, status: "Revoked" } : m)),
    );
    if (target) {
      addAuditLog(
        "member.revoked",
        target.email,
        "team_key_access_revoked=immediate; org_keys_intact=true",
      );
    }
  }

  function markAllNotificationsRead() {
    setAllNotifications((prev) =>
      prev.map((n) => (n.workspaceId === activeWorkspace.id ? { ...n, read: true } : n)),
    );
  }

  function updateFallbackPolicy(patch: Partial<FallbackPolicy>) {
    setFallbackPolicies((prev) => ({
      ...prev,
      [activeWorkspace.id]: { ...fallbackPolicy, ...patch },
    }));
    addAuditLog("policy.fallback_updated", activeWorkspace.name, JSON.stringify(patch));
  }

  function updateLimitPolicy(patch: Partial<LimitPolicy>) {
    setLimitPolicies((prev) => ({
      ...prev,
      [activeWorkspace.id]: { ...limitPolicy, ...patch },
    }));
    addAuditLog("policy.limits_updated", activeWorkspace.name, JSON.stringify(patch));
  }

  return (
    <WorkspaceContext.Provider
      value={{
        activeNav,
        setActiveNav,
        workspaces,
        activeWorkspace,
        switchWorkspace,
        createWorkspace,
        models: MODEL_CATALOG,
        permittedModels,
        selectedModelRef,
        setSelectedModelRef,
        selectedAccessSource,
        setSelectedAccessSource,
        connections,
        addConnection,
        toggleConnectionHealth,
        removeConnection,
        conversations,
        activeConversationId,
        setActiveConversationId,
        createNewConversation,
        appendMessagePair,
        saveMessageToProject,
        toggleShareMessage,
        ledger,
        usageEvents,
        recordCreditLifecycle,
        resetSixHourWindow,
        aiTeams,
        selectedTeamId,
        setSelectedTeamId,
        updateTeamRoleModel,
        createTwoModelTeam,
        tasks,
        addOrUpdateTask,
        projects,
        createProject,
        members,
        inviteMember,
        revokeMember,
        auditLogs,
        addAuditLog,
        notifications,
        markAllNotificationsRead,
        pushNotification,
        fallbackPolicy,
        updateFallbackPolicy,
        limitPolicy,
        updateLimitPolicy,
        consentRequest,
        setConsentRequest,
        councilSeedPrompt,
        setCouncilSeedPrompt,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error("useWorkspace must be used within WorkspaceProvider");
  return ctx;
}
