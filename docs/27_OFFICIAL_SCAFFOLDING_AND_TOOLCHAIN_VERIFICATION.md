# Official Scaffolding & Toolchain Verification — Sugu OS

Status: **Canonical Milestone 0 bootstrap policy**  
Applies to: monorepo root, Sugu Business Mobile, Sugu Commerce Web, Sugu Business Desktop, Supabase local tooling, and future framework bootstrap work

---

## 1. Why this policy exists

Framework CLIs, templates, recommended flags, supported package-manager behavior, SDK versions and starter layouts change over time. Coding agents must not bootstrap Sugu OS from memory, stale snippets, third-party tutorials or guessed commands.

**At the moment each application is initialized, the agent must search the current official documentation and use the official initialization path that is valid at that time.**

The product documentation defines architecture and constraints. The framework maintainers' current official documentation defines the exact bootstrap command and supported flags.

---

## 2. Official-source-only rule

Before running a scaffold command, the agent must verify the command from the maintainers' official documentation or official maintained repository.

Preferred source order:

1. official framework documentation
2. official CLI reference
3. official maintained GitHub repository/examples linked by the framework docs
4. official release notes when migration/version context is needed

Do **not** use as the source of truth when an official source exists:

- blog tutorials
- Stack Overflow answers
- Reddit posts
- YouTube walkthroughs
- copied commands from old projects
- AI memory
- unofficial starter repositories
- package README pages from unrelated third parties

Third-party material may be consulted only for troubleshooting after the official path is understood; it may not replace the canonical bootstrap source.

---

## 3. Mandatory pre-scaffold workflow

For **each** first-party application or foundational tool:

1. Search the web for the official current documentation.
2. Confirm the page belongs to the official project/maintainer domain or repository.
3. Read the current getting-started/scaffolding section.
4. Confirm the current CLI package/command, supported template, package-manager behavior and relevant flags.
5. Run the CLI's current `--help` or equivalent when available before execution.
6. Choose the smallest official template that matches Sugu's canonical architecture.
7. Execute the official scaffold into the canonical monorepo path, or scaffold in a temporary directory and move the generated project when the CLI cannot target an existing workspace safely.
8. Remove any nested lockfile created by the scaffold and return dependency ownership to the root pnpm workspace.
9. Run root `pnpm install` so the single root `pnpm-lock.yaml` becomes authoritative.
10. Run the generated application's official smoke/start command and then the Sugu root/Turborepo check.
11. Record the source, date, command, version/template and any adaptation in `PROGRESS.md` under the Milestone 0 bootstrap log.

The agent must not silently hand-author a framework starter because it remembers what the files usually look like.

---

## 4. Required official frameworks to verify in Milestone 0

### Sugu Business Mobile

Canonical architecture: Expo + React Native + Expo Router + TypeScript.

The agent must search current **Expo official documentation** immediately before initialization and use the official Expo project-creation tool/template recommended there.

Requirements:

- target path: `apps/sugu-business-mobile`
- preserve Expo Router + TypeScript if the official recommended template provides them
- use pnpm-compatible behavior
- do not keep a nested lockfile
- root Sugu `AGENTS.md` remains authoritative
- if the official scaffolder generates local AI-agent files, inspect them for version-specific Expo guidance; do not allow them to override Sugu product/security rules

### Sugu Commerce Web

Canonical architecture: TanStack Start + React + TanStack Router + TypeScript.

The agent must search current **TanStack Start official documentation** immediately before initialization and use the official CLI/Builder/example path recommended for a local project at that time.

Requirements:

- target path: `apps/sugu-commerce-web`
- React + TypeScript
- preserve the official current TanStack Start structure rather than recreating it from memory
- configure Tailwind/shadcn only using current official project-compatible instructions
- do not keep a nested lockfile

### Sugu Business Desktop

Canonical architecture: Electron + React + TypeScript with Electron Forge and a secure main/preload/renderer split.

The agent must search current **Electron Forge official documentation** immediately before initialization and use the official project creation tool and an official maintained TypeScript template. If React requires a post-scaffold integration step, use the current official Electron Forge React integration guide.

Requirements:

- target path: `apps/sugu-business-desktop`
- prefer the current official Forge template that best matches the documented Vite/TypeScript renderer architecture
- React integration follows current official Electron Forge guidance
- no community Electron starter/boilerplate as the base
- do not keep a nested lockfile
- after scaffold, immediately enforce Sugu Electron security rules from `24_DESKTOP_SECURITY_PACKAGING_HARDWARE.md`

### Monorepo root

Canonical architecture: pnpm workspaces + Turborepo.

The agent must verify current **pnpm** and **Turborepo** official documentation before root initialization/configuration. If an official `create-turbo` bootstrap is used, adapt its output to the Sugu canonical tree instead of preserving irrelevant example apps/packages.

### Supabase

Before initializing local Supabase or adding migrations/functions/type generation commands, verify the current **Supabase CLI official documentation** and use the currently supported CLI commands.

---

## 5. Current examples are not permanent commands

Documentation may show examples for orientation, but the agent must not treat them as immutable.

As of the documentation baseline, official sources may show tools such as:

```text
Expo:          create-expo-app
TanStack:      @tanstack/cli create
Electron:      create-electron-app / Electron Forge
Turborepo:     create-turbo
```

These names and flags **must be re-verified at execution time**. If official documentation has changed, follow the new official path and record the deviation.

---

## 6. Package/version policy during scaffolding

- Use the current official scaffolder rather than pinning an arbitrary old scaffolder version from this document.
- After scaffold, package versions are captured by the root `pnpm-lock.yaml`.
- Pin the repository's package manager through the root `packageManager` field.
- Do not run mixed npm/yarn/pnpm installs across apps.
- Do not upgrade a generated framework major/version merely because a newer package exists unless official compatibility and Sugu requirements are verified.
- If the official docs identify a transition/release caveat, follow it and record the choice.

---

## 7. Monorepo-safe scaffold adaptation

Official scaffolders are allowed to create files that do not fit Sugu's final monorepo conventions. The correct workflow is:

```text
Official scaffold
      ↓
Verify generated app boots
      ↓
Move/adapt into canonical apps/* workspace if needed
      ↓
Remove nested lockfile/package-manager artifacts
      ↓
Add workspace:* internal dependencies
      ↓
Root pnpm install
      ↓
Root Turbo lint/typecheck/test/build smoke
```

The agent may adapt generated code to Sugu's boundaries, but must not replace the official scaffold with a hand-built approximation.

---

## 8. Bootstrap log requirement

Milestone 0 must add a section to `PROGRESS.md` similar to:

```markdown
## Milestone 0 — Official scaffold verification log

### Mobile / Expo
- Verified: YYYY-MM-DD
- Official source: <official docs URL or canonical page title>
- CLI/tool: ...
- Exact command executed: `...`
- Template/options: ...
- Generated version(s): ...
- Monorepo adaptations: ...
- Smoke check: pass/fail

### Web / TanStack Start
...

### Desktop / Electron Forge
...

### Monorepo / pnpm + Turborepo
...

### Supabase CLI
...
```

If the coding environment cannot access the web, **do not guess**. Mark scaffolding blocked and report which official source must be verified.

---

## 9. Acceptance criteria

Milestone 0 cannot be declared complete until:

- [ ] Expo initialization was verified against current official Expo docs
- [ ] TanStack Start initialization was verified against current official TanStack docs
- [ ] Electron initialization was verified against current official Electron Forge docs when desktop is scaffolded
- [ ] pnpm/Turborepo setup was verified against current official docs
- [ ] Supabase CLI setup was verified against current official docs
- [ ] exact commands and sources are recorded in `PROGRESS.md`
- [ ] no first-party app was based on an unofficial boilerplate
- [ ] no nested lockfiles remain
- [ ] generated apps boot before major Sugu customization
- [ ] root workspace checks pass after integration

---

## 10. Coding-agent rule

**Search first, scaffold second.**

When a current official command conflicts with a command/example written elsewhere in Sugu documentation, the agent should:

1. follow the current official framework command for initialization,
2. preserve Sugu's architectural/security/product constraints, and
3. update the Sugu documentation/log if the old example is now stale.

Do not preserve an obsolete bootstrap command merely because it appears in an older project document.

## Orange Money official API verification

Orange Money is a current external integration and follows the same **search first, implement second** rule:

1. use Orange Developer/official Orange documentation only for API contract decisions
2. verify Mali availability, active Orange Money Web Payment/M Payment version, onboarding requirements, OAuth/token flow, endpoints, request/response fields, callback/status behavior and refund capabilities
3. record verified date, official source, API version and assumptions in `PROGRESS.md`
4. do not copy Orange Money endpoint examples from blogs/old SDKs when they conflict with or are absent from current official material
5. production activation requires Orange Mali commercial approval in addition to passing code tests

See `29_ORANGE_MONEY_API_INTEGRATION.md`.
