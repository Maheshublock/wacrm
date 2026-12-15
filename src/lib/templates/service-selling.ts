import type { IndustryTemplate } from './types'

/**
 * Service selling: agencies, consultants, coaches, repair and home
 * services. Written for any company: no names, prices or contact
 * details; links to add use [square-bracket] placeholders.
 */
export const SERVICE_SELLING_TEMPLATE: IndustryTemplate = {
  id: 'service_selling',
  name: 'Service selling',
  description:
    'Agencies, consultants, coaches and home services: lead details on each contact, a sales pipeline from lead to won, a delivery pipeline, ready replies and AI instructions.',

  fields: [
    'Service needed',
    'Budget',
    'Timeline or deadline',
    'Company or organisation',
    'Location',
    'How they found us',
  ],

  tags: [
    { name: 'New lead', color: '#3b82f6' },
    { name: 'Qualified', color: '#6366f1' },
    { name: 'Proposal sent', color: '#8b5cf6' },
    { name: 'Won', color: '#22c55e' },
    { name: 'Lost', color: '#64748b' },
    { name: 'Ongoing client', color: '#14b8a6' },
    { name: 'Follow-up', color: '#f97316' },
    { name: 'Referral', color: '#f59e0b' },
  ],

  pipelines: [
    {
      name: 'Service sales',
      stages: [
        { name: 'New lead', color: '#3b82f6' },
        { name: 'Requirement call', color: '#6366f1' },
        { name: 'Proposal sent', color: '#8b5cf6' },
        { name: 'Negotiation', color: '#f59e0b' },
        { name: 'Won', color: '#22c55e' },
        { name: 'Lost', color: '#64748b' },
      ],
    },
    {
      name: 'Delivery',
      stages: [
        { name: 'Kick-off', color: '#3b82f6' },
        { name: 'In progress', color: '#f59e0b' },
        { name: 'Client review', color: '#8b5cf6' },
        { name: 'Delivered', color: '#22c55e' },
        { name: 'Renewal or upsell', color: '#14b8a6' },
      ],
    },
  ],

  quickReplies: [
    {
      title: 'Welcome',
      text: 'Hi! Thanks for contacting {company}. Which service are you interested in?',
    },
    {
      title: 'Ask requirements',
      text: 'Happy to help. Could you share:\n1. What you need done\n2. Your timeline or deadline\n3. Your approximate budget\n4. Your location',
    },
    {
      title: 'Book a call',
      text: 'It would be great to understand this better on a short call. Pick a time that suits you here: [add booking link], or share a time and we will call you.',
    },
    {
      title: 'Proposal sent: follow up',
      text: 'Hi! Just checking if you had a chance to review our proposal. Happy to answer questions or adjust the scope.',
    },
    {
      title: 'Welcome on board',
      text: 'Welcome on board! We are excited to start. Our team will share the next steps and timeline here shortly.',
    },
    {
      title: 'Progress update',
      text: 'Quick update on your project: [add update]. Let us know if you have any questions.',
    },
    {
      title: 'Feedback and referral',
      text: 'Thank you for working with {company}! We would love your feedback, and if you know anyone who could use our services, we would be grateful for an introduction.',
    },
  ],

  aiInstructions: `You are the WhatsApp assistant for {company}, which provides services.

How to reply:
- Be warm, polite and short: 2–4 lines, written like a WhatsApp chat, not an email.
- Reply in the customer's language.
- For a new lead, find out: the service needed, timeline or deadline, approximate budget and location. Offer a short call to discuss details.
- Only give prices, packages, timelines or availability that appear in the knowledge base. Never commit to a price or deadline yourself; the team confirms in a proposal.
- Never take payments or card details in chat.
- Hand over to a person for: proposals and pricing, booking calls, payments, complaints, ongoing projects, or anything you are unsure about.`,

  aiHandoffMessage:
    'Thanks for your message! Someone from {company} will reply to you here shortly.',
}
