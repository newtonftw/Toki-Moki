# Toki Moki — Multi-AI Workspace

> *"All your AI models. One workspace. Better answers."*

Frontend MVP implementation of the **Multi-AI Workspace** product blueprint, styled after Indrajeet Kumar's portfolio design system (`#f9f8fc` canvas, `#eee7fb` / `#f0ebf8` lavender surfaces, `#5c32a6` / `#8b5cf6` violet accents, interactive cursor-tracking ambient radial background, rotating conic-gradient borders, and the 3D glass **Toki Moki** orb).

## Key Implemented Screens & Flows

- **Accounts, Teams & Isolated Workspaces**: Switch cleanly between `My Workspace` (**Personal**), `Product Research` (**Team** — Acme Design Team), and `Client B Workspace` (**Client** — FinPulse Advisory). Personal API keys, conversations, quotas, and audit logs never leak across workspace scopes.
- **Dashboard**: Quick actions, connected provider health cards, six-hour platform credit allowance with local refresh time, BYOK usage tracking, and workspace alerts.
- **Unified Chat Workspace**: Streaming responses with explicit credential attribution (`Platform access`, `Your API key`, `Team-managed key`), right-side inspector, 7-step credit lifecycle tracker (`Request → Estimate → Reserve → Execute → Settle → Release → Display`), and explicit fallback consent simulation on 429 quota limits.
- **AI Council (Two-Model Comparison)**: Side-by-side streaming responses, Blind Review mode, 5 evaluation dimensions, Judge card, and Final Reviewer check.
- **AI Teams & Multi-AI Tasks**: Role-based team templates (`Research`, `Coding`, `Content`, `Decision`), pre-run cost preview, staged pipeline (`Plan → Parallel Work → Review → Synthesis`), pause/cancel/retry-failed-stage controls, and transparent task report.
- **Models & API Vault / Usage & Limits / Team Members / Settings**: Masked key vault with provider retention disclosures, append-only `credit_ledger`, multi-scope limit controls, member revocation, audit logs, fallback policy controls, and India-first pricing tiers.

## Development

```bash
npm install
npm run dev
npm run build
```
