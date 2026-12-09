/**
 * Persona prefix and suffix overrides as a composable row.
 *
 * Registers prefix and suffix as ordinary scoped system sections. Disposing
 * the plugin reveals any inherited or earlier same-scope persona definitions.
 * @module @deepseek-ai/dsh-persona
 */

import type { Context } from '@deepseek-ai/cordis'
import z from '@deepseek-ai/schemastery'
import type {} from '@deepseek-ai/dsh-system-prompt'
import { PERSONA_PREFIX_SECTION, PERSONA_SUFFIX_SECTION } from '@deepseek-ai/dsh-system-prompt'

export { PERSONA_PREFIX_SECTION, PERSONA_SUFFIX_SECTION }

/** Cordis plugin name. */
export const name = 'persona'

/** A complete `{{cwd}}` group, the only form the prompt registry interpolates. */
const CWD_REFERENCE = /\{\{cwd\}\}/

/** The prompt registry this row contributes to. */
export const inject = ['systemPrompt']

/** Plugin config: the persona text this composition contributes. */
export interface Config {
  /**
   * Persona prose rendered as the `deployment:persona-prefix` section. A template:
   * complete `{{…}}` groups interpolate strictly against registered prompt
   * variables. Empty text drops the section at render, matching the registry.
   */
  prefix: string
  /**
   * Persona suffix template rendered after first-party guidance. Omitted or empty
   * text shadows the deployment suffix away; interpolation is strict.
   */
  suffix?: string
  /** Make the prefix the complete system prompt, suppressing the suffix and every other section. */
  complete?: boolean
  /** Suppress dynamic runtime-context snapshots for this persona's agent scope. */
  includeRuntimeContext?: boolean
}

/** Runtime schema for the persona row. */
export const Config: z<Config> = z.object({
  prefix: z.string().required(),
  suffix: z.string().default(''),
  complete: z.boolean().default(false),
  includeRuntimeContext: z.boolean().default(true),
})

/**
 * Register persona prefix and suffix overrides in the mounting context.
 * @param ctx - context owning the registrations and their scope visibility.
 * @param config - the prefix, suffix, and complete-prompt policy.
 */
export function apply(ctx: Context, config: Config): void {
  ctx.systemPrompt.section({
    name: PERSONA_PREFIX_SECTION,
    order: ctx.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_PREFIX'),
    text: config.prefix,
    complete: config.complete ?? false,
  })
  ctx.systemPrompt.section({
    name: PERSONA_SUFFIX_SECTION,
    order: ctx.systemPrompt.getSectionOrder('DEPLOYMENT_PERSONA_SUFFIX'),
    text: config.suffix ?? '',
  })
  // Fork compatibility: upstream registers no `cwd` prompt variable, so a persona that still says
  // `{{cwd}}` fails every assembly and, left unchecked, every turn. Resolve it for this scope only
  // when the text asks for it, so a persona without the reference registers nothing extra.
  if (CWD_REFERENCE.test(config.prefix) || CWD_REFERENCE.test(config.suffix ?? '')) {
    ctx.effect(
      () => ctx.systemPrompt.variable('cwd', context => context.session?.header.cwd ?? process.cwd()),
      'persona.cwd()',
    )
  }
  if (!(config.includeRuntimeContext ?? true)) ctx.systemPrompt.suppressRuntimeContext()
}
