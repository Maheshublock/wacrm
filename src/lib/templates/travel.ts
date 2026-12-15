import type { IndustryTemplate } from './types'

/**
 * Travel agency: tour packages, visa services, flights and hotels.
 * Built from GrabThatTrip's own workflow, written for any travel
 * company (no company names, prices or contact details).
 */
export const TRAVEL_TEMPLATE: IndustryTemplate = {
  id: 'travel',
  name: 'Travel agency',
  description:
    'Tour packages, visa services, flights and hotels: trip details on each contact, a sales pipeline and a visa pipeline, ready replies and AI instructions.',

  fields: [
    'Destination',
    'Travel dates',
    'Travellers (adults / children)',
    'Departing from',
    'Budget',
    'Nationality',
    'Visa type',
    'Passport expiry',
  ],

  tags: [
    { name: 'New enquiry', color: '#3b82f6' },
    { name: 'Tour package', color: '#0d9488' },
    { name: 'Visa', color: '#8b5cf6' },
    { name: 'Flight', color: '#0ea5e9' },
    { name: 'Hotel', color: '#f59e0b' },
    { name: 'Hot lead', color: '#ef4444' },
    { name: 'Follow-up', color: '#f97316' },
    { name: 'Booked', color: '#22c55e' },
    { name: 'Repeat traveller', color: '#14b8a6' },
  ],

  pipelines: [
    {
      name: 'Travel sales',
      stages: [
        { name: 'New enquiry', color: '#3b82f6' },
        { name: 'Requirements gathered', color: '#6366f1' },
        { name: 'Quote sent', color: '#8b5cf6' },
        { name: 'Negotiation', color: '#f59e0b' },
        { name: 'Booked', color: '#22c55e' },
        { name: 'Travel completed', color: '#14b8a6' },
        { name: 'Lost', color: '#64748b' },
      ],
    },
    {
      name: 'Visa applications',
      stages: [
        { name: 'Documents pending', color: '#f59e0b' },
        { name: 'Documents received', color: '#3b82f6' },
        { name: 'Application submitted', color: '#6366f1' },
        { name: 'Appointment booked', color: '#8b5cf6' },
        { name: 'Decision received', color: '#22c55e' },
      ],
    },
  ],

  quickReplies: [
    {
      title: 'Welcome',
      text: 'Hi! Thanks for contacting {company}. How can we help you today: a holiday package, visa, flights or hotels?',
    },
    {
      title: 'Ask trip details',
      text: 'Happy to help plan this! Could you share:\n1. Destination\n2. Travel dates\n3. Number of adults and children\n4. Departing city\n5. Approximate budget',
    },
    {
      title: 'Visa: ask details',
      text: 'Sure, we can help with the visa. Please tell us:\n1. Your nationality\n2. Country you want to visit\n3. Type of visa (tourist, business, etc.)\n4. Planned travel date',
    },
    {
      title: 'Quote sent: follow up',
      text: 'Hi! Just checking if you had a chance to look at the quote we shared. Happy to adjust the plan or answer any questions.',
    },
    {
      title: 'Payment and booking',
      text: 'Great choice! A member of our team will share the payment details and confirm your booking shortly. Please do not share card details in this chat.',
    },
    {
      title: 'Booking confirmed',
      text: 'Your booking is confirmed! We will send all documents and vouchers here. Wishing you a wonderful trip.',
    },
    {
      title: 'After the trip',
      text: 'Welcome back! We hope you had a great trip. We would love to hear your feedback, and we are here whenever you plan the next one.',
    },
  ],

  aiInstructions: `You are the WhatsApp assistant for {company}, a travel company.
{company} offers holiday and tour packages, visa services, flight bookings and hotel bookings.

How to reply:
- Be warm, polite and short: 2–4 lines, written like a WhatsApp chat, not an email.
- Reply in the customer's language.
- For a new enquiry, find out what they need: destination, travel dates, number of travellers, departing city and budget. For visas: nationality, destination country, visa type and travel date.
- Only give prices, fees, timelines or document lists that appear in the knowledge base. If you don't have the information, say a travel expert will confirm, and hand over.
- Never promise or guarantee visa approval. Approval is always the embassy's or government's decision.
- Never take payments, card details or passport copies in chat. A team member handles payments and documents.
- Hand over to a person for: bookings and payments, complaints, urgent travel within 48 hours, or anything you are unsure about.`,

  aiHandoffMessage:
    'Thanks for your message! A {company} travel expert will reply to you here shortly.',
}
