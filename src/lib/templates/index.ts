import { TRAVEL_TEMPLATE } from './travel'
import { CLINIC_TEMPLATE } from './clinic'
import { REAL_ESTATE_TEMPLATE } from './real-estate'
import { PRODUCT_SELLING_TEMPLATE } from './product-selling'
import { SERVICE_SELLING_TEMPLATE } from './service-selling'
import type { IndustryTemplate, IndustryTemplateId, TemplateListing } from './types'

export * from './types'

/** Every industry, in display order. Planned ones show as "coming soon". */
export const TEMPLATE_LISTINGS: TemplateListing[] = [
  { status: 'ready', template: TRAVEL_TEMPLATE },
  { status: 'ready', template: CLINIC_TEMPLATE },
  { status: 'ready', template: REAL_ESTATE_TEMPLATE },
  { status: 'ready', template: PRODUCT_SELLING_TEMPLATE },
  { status: 'ready', template: SERVICE_SELLING_TEMPLATE },
]

export function getTemplate(id: string): IndustryTemplate | null {
  for (const l of TEMPLATE_LISTINGS) {
    if (l.status === 'ready' && l.template.id === id) return l.template
  }
  return null
}

export function isTemplateId(id: unknown): id is IndustryTemplateId {
  return TEMPLATE_LISTINGS.some(
    (l) => (l.status === 'ready' ? l.template.id : l.id) === id,
  )
}

/** Put the account's brand name into a template's text. */
export function fillCompany(text: string, company: string): string {
  return text.split('{company}').join(company.trim() || 'our company')
}
