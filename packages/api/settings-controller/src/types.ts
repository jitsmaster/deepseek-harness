/**
 * Browser-safe failure vocabulary and model catalog values of the configuration
 * surfaces this package serves. The redacted views live with their seam in
 * `@deepseek-ai/dsh-settings/types`, whose Cordis event declarations already
 * register that file for the Client compilation face.
 *
 * The `authorization/notice`/`authorization/prompt` Events declarations and
 * the `AuthorizationEntryView`/`AuthorizationOutcomeView` Remote boundary
 * types below belong to `./authorization.ts`'s `AuthorizationController` in
 * every sense except reachability: they are wire concepts invented purely
 * for that controller's RPC (see its own doc comment), but the typert
 * generator requires a Remote method's boundary types to be exported from a
 * public non-root type subpath, and this package has no client-safe export
 * for `authorization.ts` itself — so they live here, the one module this
 * package already registers for the Client compilation face, and
 * `authorization.ts` re-exports/imports them rather than keeping a second copy.
 *
 * @module @deepseek-ai/dsh-api-settings-controller/types
 */

import type {
  AuthorizationMethod, AuthorizationNotice, AuthorizationOutcome, AuthorizationPrompt,
} from '@deepseek-ai/dsh-authorization/types'
import type { CredentialKey } from '@deepseek-ai/dsh-credentials/types'
import type { LlmModelBadge } from '@deepseek-ai/dsh-llm/types'

/**
 * Distributes `Omit` across a union instead of collapsing it to the fields
 * common to every member — plain `Omit<Union, K>` reads `keyof Union` as only
 * those common fields, silently dropping variant-only fields like `options`.
 */
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never

/** {@link AuthorizationPrompt} minus the field that cannot cross the wire. */
export type WireAuthorizationPrompt = DistributiveOmit<AuthorizationPrompt, 'signal'>

/** The wire view of one registered flow: {@link AuthorizationEntry} projected field-by-field. */
export interface AuthorizationEntryView {
  readonly key: CredentialKey
  readonly label: string
  readonly methods: readonly AuthorizationMethod[]
  readonly inFlight: boolean
}

/** The wire view of one finished `begin()` attempt. {@link AuthorizationOutcome} is already wire-safe verbatim. */
export type AuthorizationOutcomeView = AuthorizationOutcome

declare module '@deepseek-ai/cordis' {
  interface Events {
    /**
     * A running authorization attempt reported progress, or told the human
     * what to do next. Fire-and-forget, same as the seam's own `notify`.
     * @param payload - `key` naming the attempt's flow, and the `notice` it reported.
     * @mode emit
     */
    'authorization/notice'(payload: { key: string; notice: AuthorizationNotice }): void
    /**
     * A running authorization attempt needs an answer before it can
     * continue. `promptId` correlates this prompt with the `respond()` or
     * `decline()` call that answers it; the prompt's own `signal` never
     * crosses the wire.
     * @param payload - `key` naming the attempt's flow, the `promptId` correlating
     *   the answering call, and the wire-safe `prompt` to answer.
     * @mode emit
     */
    'authorization/prompt'(payload: { key: string; promptId: string; prompt: WireAuthorizationPrompt }): void
  }
}

declare module '@deepseek-ai/dsh-typert-protocol' {
  interface RemoteErrorDetailsMap {
    /**
     * Every seam refusal that is not a stale write: an unregistered or malformed
     * namespace, a read-only provider, schema validation, storage.
     */
    'settings/rejected': { readonly ns: string }
    /**
     * The stored revision moved after the caller read it. Its own outcome rather
     * than an invalid request: the caller must re-read and re-apply.
     */
    'settings/conflict': { readonly ns: string; readonly expected: number; readonly actual: number }
    /**
     * The provider refused a valid credential write, for example because the
     * stored document no longer parses. The details name only the reference,
     * never the value.
     */
    'credential/rejected': { readonly ref: string }
    /** No authorization flow is registered for the requested key. */
    'authorization/no-flow': { readonly key: string }
    /** The requested method is not one the registered flow offers. */
    'authorization/unknown-method': { readonly key: string; readonly method: string }
    /** An authorization attempt for this key is already running. */
    'authorization/already-in-flight': { readonly key: string }
    /** The flow resolved without committing a credential record during the attempt. */
    'authorization/not-committed': { readonly key: string }
    /** `respond()`/`decline()` named a `(key, promptId)` with no pending prompt. */
    'authorization/unknown-prompt': { readonly key: string; readonly promptId: string }
    /** Default-model initialization cannot inspect configured provider API keys. */
    'models/provider-credentials-unavailable': Record<string, never>
    /** The account provider lists no model to save as the default. */
    'models/provider-models-unavailable': { readonly provider: string }
  }
}

/** One plan-usage window of a Claude account. */
export interface ClaudeAccountWindowView {
  /** Fraction of the window used, 0 to 1. */
  readonly utilization: number
  /** Reset time in epoch seconds. */
  readonly resetsAt: number
}

/** The latest plan-usage reading of a Claude account. */
export interface ClaudeAccountUsageView {
  readonly fiveHour?: ClaudeAccountWindowView
  readonly sevenDay?: ClaudeAccountWindowView
  /** When the reading was written, in epoch milliseconds. */
  readonly updatedAt: number
}

/** One Claude Code account a person can pick. */
export interface ClaudeAccountView {
  readonly email: string
  readonly id: string
  readonly signedIn: boolean
  readonly active: boolean
  readonly signedInAt?: number
  readonly usage?: ClaudeAccountUsageView
}

/** Everything the Claude account card shows. */
export interface ClaudeAccountsStatusView {
  readonly accounts: readonly ClaudeAccountView[]
  readonly defaultAccount: { readonly email?: string }
  readonly activeAccount?: string
}

/** How a make-default request ended; a failure names its reason and carries no secret. */
export type ClaudeMakeDefaultView =
  | { readonly ok: true; readonly backupDir: string; readonly unchanged: boolean }
  | { readonly ok: false; readonly reason: string }

/** How a sign-out request ended; a failure names its reason and carries no secret. */
export type ClaudeSignOutView =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: string }

/** Confirmation that the settings document was handed to the native editor. */
export interface SettingsDocumentOpenValue {
  readonly opened: true
}

/** One adapter-owned reasoning effort for an exact model route. */
export interface ModelReasoningEffort {
  readonly id: string
  readonly name: string
  readonly description?: string
}

/** Selectable reasoning metadata for one exact model route. */
export interface ModelReasoning {
  readonly efforts: readonly ModelReasoningEffort[]
  readonly defaultEffort?: string
}

/** One model displayed inside its provider group. */
export interface ModelCatalogModel {
  readonly id: string
  readonly name: string
  readonly description?: string
  readonly reasoning?: ModelReasoning
  /** Provider-authored label shown beside the name; display data only. */
  readonly badge?: LlmModelBadge
}

/** One provider and its successfully loaded model catalog. */
export interface ModelProviderGroup {
  readonly id: string
  readonly name: string
  readonly models: readonly ModelCatalogModel[]
}

/** One provider whose model catalog lookup failed. */
export interface ModelCatalogFailure {
  readonly id: string
  readonly name: string
  readonly message: string
}

/** Exact model route saved as the deployment default. */
export interface ModelCatalogSelection {
  readonly provider: string
  readonly model: string
  readonly reasoningEffort?: string
}

/** Host-generation model catalog and the default used by unconfigured Sessions. */
export interface ModelCatalog {
  readonly default: ModelCatalogSelection
  /** Provider routes with at least one currently available catalog model. */
  readonly routableProviders: readonly string[]
  readonly groups: readonly ModelProviderGroup[]
  readonly failures: readonly ModelCatalogFailure[]
}
