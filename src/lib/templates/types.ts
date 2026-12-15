// ============================================================
// Industry templates.
//
// A template is a ready-made starting setup for one kind of business:
// contact fields, tags, deal pipelines, quick replies and the AI
// agent's instructions. An admin applies it from Settings → Industry
// template; applying is additive and safe to repeat (anything with the
// same name already in the account is left untouched).
//
// Templates are plain data, written for ANY company in that industry —
// never one company's names, prices or contact details. `{company}` in
// text is replaced with the account's brand name when applied.
// ============================================================

export type IndustryTemplateId =
  | 'travel'
  | 'clinic'
  | 'real_estate'
  | 'product_selling'
  | 'service_selling'

export interface TemplateTag {
  name: string
  /** `#rrggbb` */
  color: string
}

export interface TemplateStage {
  name: string
  color: string
}

export interface TemplatePipeline {
  name: string
  stages: TemplateStage[]
}

export interface TemplateQuickReply {
  title: string
  text: string
}

export interface IndustryTemplate {
  id: IndustryTemplateId
  /** Shown on the template card. */
  name: string
  description: string
  /** Contact fields (text). */
  fields: string[]
  tags: TemplateTag[]
  pipelines: TemplatePipeline[]
  quickReplies: TemplateQuickReply[]
  /** AI agent business context. `{company}` = the account's brand name. */
  aiInstructions: string
  /** Sent when the AI hands a chat to a person. */
  aiHandoffMessage: string
}

/** Registry entry: a built template, or one that is planned. */
export type TemplateListing =
  | { status: 'ready'; template: IndustryTemplate }
  | { status: 'planned'; id: IndustryTemplateId; name: string; description: string }
