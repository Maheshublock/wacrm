import { TRAVEL_TEMPLATE } from './travel'
import type { IndustryTemplate, IndustryTemplateId, TemplateListing } from './types'

export * from './types'

/** Every industry, in display order. Planned ones show as "coming soon". */
export const TEMPLATE_LISTINGS: TemplateListing[] = [
  { status: 'ready', template: TRAVEL_TEMPLATE },
  {
    status: 'planned',
    id: 'clinic',
    name: 'Clinic or salon',
    description: 'Appointments, patient or client details, reminders and follow-ups.',
  },
  {
    status: 'planned',
    id: 'real_estate',
    name: 'Real estate',
    description: 'Property enquiries, site visits, budgets and deal stages.',
  },
  {
    status: 'planned',
    id: 'product_selling',
    name: 'Product selling',
    description: 'Orders, catalogue questions, delivery updates and repeat buyers.',
  },
  {
    status: 'planned',
    id: 'service_selling',
    name: 'Service selling',
    description: 'Leads, proposals, bookings and after-service follow-ups.',
  },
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
