# Electron Desktop — Security, Packaging, Updates and Hardware

Status: Canonical desktop operational/security specification  
Applies to: `apps/sugu-business-desktop`

---

## 1. Security objective

Electron combines a Chromium renderer with privileged Node/Electron capabilities. Sugu OS must preserve a browser-like trust boundary for the renderer and expose only the minimum privileged capabilities required by the Sugu Business.

Official Electron guidance is the baseline. If a future Electron release changes recommended defaults, use the current official guidance and record a materially different decision in an ADR.

---

## 2. BrowserWindow security baseline

Production merchant windows must use secure web preferences equivalent to:

```ts
new BrowserWindow({
  webPreferences: {
    preload: PRELOAD_PATH,
    contextIsolation: true,
    nodeIntegration: false,
    sandbox: true,
    webSecurity: true,
  },
})
```

Additional rules:

- never enable `nodeIntegration` for merchant renderer content
- never disable `webSecurity`
- do not use the deprecated remote-style unrestricted API model
- do not expose raw `ipcRenderer` or generic `invoke(channel, payload)` to the renderer
- preload exposes purpose-built functions only
- production renderer loads only packaged/local trusted app content unless an ADR proves a remote-content design safe
- external HTTPS links open in the system browser only after URL validation/allowlisting
- deny/validate unexpected navigation and new-window attempts
- validate IPC sender/origin/window identity for privileged calls
- validate and schema-check all IPC arguments
- use a restrictive Content Security Policy
- do not interpolate untrusted data into executable code, shell commands or SQL strings

---

## 3. Preload API design

Bad:

```ts
contextBridge.exposeInMainWorld('electron', { ipcRenderer })
```

Good concept:

```ts
contextBridge.exposeInMainWorld('merchantOS', {
  files: {
    chooseCsvImport: () => ipcRenderer.invoke('files:choose-csv'),
    saveCsvExport: (input) => ipcRenderer.invoke('files:save-csv', input),
  },
  printing: {
    printReceipt: (input) => ipcRenderer.invoke('printing:receipt', input),
  },
  local: {
    queryProducts: (input) => ipcRenderer.invoke('local:products-query', input),
    enqueueCommand: (input) => ipcRenderer.invoke('local:enqueue-command', input),
  },
  app: {
    version: () => ipcRenderer.invoke('app:version'),
    checkForUpdate: () => ipcRenderer.invoke('app:check-update'),
  },
})
```

Every IPC channel must have:

- documented input/output schema
- authorization/trust check when relevant
- bounded payload sizes
- error normalization
- timeout/cancellation behavior for long operations where practical
- tests for malformed/untrusted input

---

## 4. Local secrets and auth sessions

Electron `safeStorage` or an equivalent OS-backed secure-storage mechanism selected by ADR should protect persisted sensitive session material.

Rules:

- no service-role key anywhere in the desktop package
- publishable/anon Supabase client credential is not treated as a secret; RLS remains mandatory
- access/refresh tokens must never enter application logs
- do not store refresh tokens in plaintext custom SQLite tables
- encrypt/protect any persisted credentials before writing them to disk
- sign-out clears stored auth material
- diagnostics redact session values
- crash reporting must scrub secrets/PII

If the target OS cannot provide the expected secure-storage semantics, document the limitation and either fail closed for persistent login or obtain explicit security approval through an ADR.

---

## 5. Local SQLite security and integrity

The local database contains operational merchant data and may include customer PII.

Requirements:

- database path lives in the application data directory, not an arbitrary user-selected path
- schema migrations are deterministic/versioned
- parameterized SQL only
- main process owns database access
- renderer never receives a filesystem path that grants arbitrary DB access
- unsynced command outbox is protected from ordinary cache-reset actions
- corruption detection/recovery path is documented
- local cache reset requires confirmation and must refuse while unsynced commands exist unless an explicit export/recovery path is used
- logout/merchant removal follows documented local-retention rules

Full local database encryption is not assumed unless an ADR selects and tests a supported mechanism. Do not advertise local disk encryption if only individual secrets are protected by `safeStorage`.

---

## 6. Electron fuses and package hardening

At packaging time, review and enable appropriate Electron fuses that reduce unnecessary attack surface. The exact fuse set depends on the selected Electron/Forge versions, but the decision must be captured in packaging configuration and tests.

Also evaluate ASAR integrity/package integrity features supported by the selected Electron/Forge toolchain.

Security hardening must not be an undocumented manual release step.

---

## 7. Packaging toolchain

Default: Electron Forge.

Expected repository structure:

```text
apps/sugu-business-desktop/
├─ src/
│  ├─ main/
│  ├─ preload/
│  └─ renderer/
├─ forge.config.ts
├─ package.json
└─ tests/
```

Packaging configuration is source controlled. CI should create reproducible artifacts from a clean checkout plus protected signing credentials.

Do not commit signing certificates/private keys to the repository.

---

## 8. Platform targets

Desktop P1 primary release target is **Windows x64**. This keeps the first desktop support matrix narrow while fitting the dominant desktop OS family in the target market. Exact minimum supported Windows version is pinned from the selected stable Electron release and validated against pilot hardware before release.

macOS and Linux packaging are P2 unless a commercial pilot requires earlier support. Windows ARM is P2/device-demand driven.

The architecture must not hardcode assumptions preventing later Windows/macOS/Linux packaging where Electron supports the required APIs.

For every supported target document:

- minimum OS version compatible with the pinned Electron release
- CPU architectures produced
- installer format
- signing/notarization requirements
- update mechanism
- printer/scanner compatibility test set
- known limitations

Do not promise an OS version merely because Electron can technically launch on it; support requires CI/release testing.

---

## 9. Code signing and notarization

Production desktop artifacts must be signed according to target-platform requirements before broad merchant distribution.

Release credentials:

- live in CI/release secret storage
- are access-controlled
- are rotated/revoked through documented process
- never appear in logs or artifacts

For macOS, notarization is part of release readiness when macOS becomes supported. Windows installer/application signing is required for a production Windows distribution plan.

---

## 10. Auto-update policy

Electron supports update mechanisms, but update behavior is part of product safety because Sugu OS may be running during active sales.

Rules:

- never install an update in the middle of a sale without explicit safe-state handling
- checking/downloading may be automatic if it does not interrupt operations
- installation should occur on app restart/quit or explicit merchant action
- display update state/errors in Settings/Diagnostics
- verify update source/signature/integrity according to selected distribution mechanism
- failed update must leave the existing working installation usable
- schema migrations must be backward/recovery aware
- local outbox must survive application update
- support staged release channels only if operational capacity exists

`autoUpdater` behavior differs by platform, so implementation must follow the selected target's official Electron/Forge guidance rather than invent a cross-platform abstraction that hides unsupported behavior.

---

## 11. Release channels

Recommended when desktop grows beyond pilots:

- `internal` — team/testing
- `pilot` — selected merchants
- `stable` — production

A channel change must not switch Supabase production/staging environments accidentally. Environment and update channel are separate concepts.

---

## 12. Hardware adapter architecture

```text
Renderer feature
      ↓
Typed desktop capability interface
      ↓
Preload IPC
      ↓
Main-process adapter
      ↓
OS / printer / scanner / filesystem
```

Hardware errors return normalized results such as:

```ts
type HardwareErrorCode =
  | 'DEVICE_NOT_FOUND'
  | 'DEVICE_BUSY'
  | 'PERMISSION_DENIED'
  | 'UNSUPPORTED_DEVICE'
  | 'PRINT_FAILED'
  | 'USER_CANCELLED'
  | 'UNKNOWN_HARDWARE_ERROR'
```

Do not reuse canonical server/business error codes for local hardware failures; map them into a distinct client error namespace.

---

## 13. Receipt printing

P1 supports desktop receipt printing through an adapter.

Requirements:

- receipt data comes from canonical completed order/payment snapshots
- printing never changes order/payment state
- user can retry print without creating a new sale
- preview/print uses the same receipt rendering data as reprint
- printer selection/preferences are local device settings
- failures are visible and retryable
- offline completed sales can print from the local committed receipt snapshot

Initial implementation may use Electron/Chromium printing. Specialized ESC/POS or vendor SDK integration is added only behind the same adapter.

---

## 14. Barcode scanners

P1 baseline:

- support keyboard/HID scanners without a native driver
- configurable suffix handling when required by device
- barcode normalization occurs in shared/application code
- scanner input cannot submit destructive actions merely because a barcode contains control characters
- manual search remains available if hardware fails

P2/device-specific adapters may add direct USB/serial/Bluetooth APIs only after hardware is selected and tested.

---

## 15. Cash drawers

Cash drawer integration is P2.

Rules:

- opening a drawer is a local hardware side effect, not proof of payment
- failure to open drawer cannot undo an already-completed cash sale
- only authorized checkout/cash workflows may request drawer open
- manual diagnostic open requires an elevated capability/audit event if introduced

---

## 16. File import/export

File operations use native dialogs in the main process.

### Import

- allow only expected file extensions/types
- size limits
- parse/validate using `16_IMPORT_EXPORT_AND_MIGRATION.md`
- never execute imported content
- large parsing should avoid blocking Electron main/UI thread
- imports must preserve preview/error-row/commit semantics

### Export

- renderer requests logical export
- main process prompts destination
- filenames are sanitized
- prevent path traversal/implicit overwrite
- exports contain only currently authorized tenant data

---

## 17. External links and deep links

- external URLs open in the default browser after scheme/host validation
- never pass untrusted strings directly to shell/file execution APIs
- if custom deep links are introduced, parse them in main process and accept only explicit route/action schemas
- deep links never execute privileged mutations without normal authorization/confirmation

---

## 18. Crash handling and diagnostics

Capture enough information to support merchants without leaking data.

Diagnostics may include:

- app version/build/channel
- OS/architecture
- local DB schema version
- pending outbox count
- last successful sync timestamp
- sanitized error codes
- printer adapter/selected printer metadata without document contents
- update state

Never include:

- refresh/access tokens
- service secrets
- full payment credentials
- unnecessary message/customer content
- signing credentials

---

## 19. Desktop testing matrix

### Unit

- preload input schemas
- shortcut registry
- barcode parser
- receipt renderer data mapping
- file validation
- updater state reducer

### Main-process integration

- SQLite migrations
- durable outbox restart
- secure-storage adapter
- IPC validation
- file save/open cancellation/errors
- printer adapter failure paths

### Renderer integration

- POS keyboard flow
- dense inventory/order tables
- offline indicators
- permission-denied states
- update/diagnostic UI

### Security

- `nodeIntegration=false`
- `contextIsolation=true`
- sandbox enabled
- arbitrary IPC channel unavailable
- malformed IPC rejected
- navigation/new-window restrictions
- no service role in packaged renderer/main bundle
- CSP present

### E2E

- sign in → select merchant → sell online
- sell offline → restart → reconnect → exactly-once sync
- WhatsApp order appears and is fulfilled from desktop
- receipt printer failure after committed sale leaves sale valid
- CSV import preview/validation
- update check/download/install safe-state flow on supported target

---

## 20. CI/release gates for desktop

A desktop release cannot ship unless:

- typecheck/lint/tests pass for main/preload/renderer
- packaged smoke test passes
- Electron security assertions pass
- no secret scanner finding in artifact/config
- local DB migration test passes from prior supported schema
- offline outbox survives upgrade test
- RLS/canonical business integration suite passes
- installer/package produced for supported target
- code signing verification passes when required
- update metadata/artifact validation passes when auto-update enabled
- release notes/changelog updated

---

## 21. Operational recovery

Document support procedures for:

- app will not start
- corrupt local cache
- unsynced outbox exists
- printer unavailable
- failed update
- auth/session reset
- merchant switched to wrong branch

Support tooling must prioritize preserving unsynced sale/expense commands before resetting local state.

---

## 22. Official implementation references

Use current official documentation at implementation time:

- Electron security: https://www.electronjs.org/docs/latest/tutorial/security
- Context isolation: https://www.electronjs.org/docs/latest/tutorial/context-isolation
- Process sandboxing: https://www.electronjs.org/docs/latest/tutorial/sandbox
- Process model: https://www.electronjs.org/docs/latest/tutorial/process-model
- Preload scripts: https://www.electronjs.org/docs/latest/tutorial/tutorial-preload
- IPC: https://www.electronjs.org/docs/latest/tutorial/ipc
- `safeStorage`: https://www.electronjs.org/docs/latest/api/safe-storage
- Electron fuses: https://www.electronjs.org/docs/latest/tutorial/fuses
- ASAR integrity: https://www.electronjs.org/docs/latest/tutorial/asar-integrity
- Updating applications: https://www.electronjs.org/docs/latest/tutorial/updates
- Code signing: https://www.electronjs.org/docs/latest/tutorial/code-signing
- Electron Forge: https://www.electronforge.io/
- StatCounter Mali desktop OS reference (used only to justify Windows-first product targeting): https://gs.statcounter.com/os-market-share/desktop/mali

These links are references, not pinned-version requirements.

## Orange Money Electron security

- Never place Orange Client ID/Secret, bearer tokens or merchant privileged credentials in renderer/preload bundles.
- External Orange payment pages/handoffs must follow strict allowlisted navigation/open-external policy; arbitrary URLs cannot open privileged Electron contexts.
- Renderer messages cannot set payment status directly.
- Local logs/crash dumps redact provider tokens, authorization headers, OTPs and sensitive callback content.
- Offline desktop mode never fabricates API-verified Orange success.

See `29_ORANGE_MONEY_API_INTEGRATION.md`.
