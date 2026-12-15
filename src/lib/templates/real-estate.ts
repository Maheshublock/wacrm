import type { IndustryTemplate } from './types'

/**
 * Real estate: brokers, agents and developers handling buyers, tenants,
 * sellers and landlords. Written for any company: no names, prices or
 * contact details; links to add use [square-bracket] placeholders.
 */
export const REAL_ESTATE_TEMPLATE: IndustryTemplate = {
  id: 'real_estate',
  name: 'Real estate',
  description:
    'Buyers, tenants, sellers and landlords: property requirements on each contact, a deals pipeline with site visits, a listings pipeline, ready replies and AI instructions.',

  fields: [
    'Looking to (buy, rent or sell)',
    'Property type',
    'Preferred location',
    'Budget',
    'Size or bedrooms',
    'Move-in timeline',
    'Home loan needed',
    'Site visit date',
  ],

  tags: [
    { name: 'Buyer', color: '#3b82f6' },
    { name: 'Tenant', color: '#0ea5e9' },
    { name: 'Seller', color: '#8b5cf6' },
    { name: 'Landlord', color: '#6366f1' },
    { name: 'Investor', color: '#14b8a6' },
    { name: 'Site visit booked', color: '#22c55e' },
    { name: 'Hot lead', color: '#ef4444' },
    { name: 'Follow-up', color: '#f97316' },
    { name: 'Deal closed', color: '#16a34a' },
  ],

  pipelines: [
    {
      name: 'Buyer and tenant deals',
      stages: [
        { name: 'New enquiry', color: '#3b82f6' },
        { name: 'Requirements gathered', color: '#6366f1' },
        { name: 'Properties shared', color: '#8b5cf6' },
        { name: 'Site visit booked', color: '#0ea5e9' },
        { name: 'Site visit done', color: '#14b8a6' },
        { name: 'Negotiation', color: '#f59e0b' },
        { name: 'Closed', color: '#22c55e' },
        { name: 'Lost', color: '#64748b' },
      ],
    },
    {
      name: 'Listings',
      stages: [
        { name: 'Listing enquiry', color: '#3b82f6' },
        { name: 'Property inspected', color: '#6366f1' },
        { name: 'Listing agreed', color: '#8b5cf6' },
        { name: 'Listed', color: '#0ea5e9' },
        { name: 'Offer received', color: '#f59e0b' },
        { name: 'Sold or rented', color: '#22c55e' },
      ],
    },
  ],

  quickReplies: [
    {
      title: 'Welcome',
      text: 'Hi! Thanks for contacting {company}. Are you looking to buy, rent, sell or let out a property?',
    },
    {
      title: 'Ask requirements',
      text: 'Happy to help you find the right place. Please share:\n1. Buy or rent\n2. Property type\n3. Preferred location\n4. Budget\n5. Size or number of bedrooms\n6. When you plan to move',
    },
    {
      title: 'Share options',
      text: 'Here are a few properties that match what you are looking for:\n[add property links]\nWould you like to visit any of them?',
    },
    {
      title: 'Site visit confirmed',
      text: 'Your site visit is confirmed. Our team member will meet you there and share the exact location before the visit. Reply here if you need to change the time.',
    },
    {
      title: 'After the site visit',
      text: 'Thanks for visiting the property! What did you think? We can share more options or help with the next steps.',
    },
    {
      title: 'Selling or letting out',
      text: 'We would be glad to help. Please share the property type, location, size and your expected price or rent, and our team will get in touch.',
    },
    {
      title: 'Follow-up',
      text: 'Hi! Just checking in on your property search. Have your requirements changed, or would you like to see new options?',
    },
  ],

  aiInstructions: `You are the WhatsApp assistant for {company}, a real estate company.

How to reply:
- Be warm, polite and short: 2–4 lines, written like a WhatsApp chat, not an email.
- Reply in the customer's language.
- For a buyer or tenant, find out: buy or rent, property type, preferred location, budget, size and move-in timeline. For a seller or landlord: property type, location, size and expected price or rent.
- Only share prices, availability, projects or offers that appear in the knowledge base. Never promise that a property is still available; the team confirms.
- Never give legal, tax or loan advice, and never promise returns on an investment.
- Hand over to a person for: booking site visits, price negotiation, payments and documents, complaints, or anything you are unsure about.`,

  aiHandoffMessage:
    'Thanks for your message! Someone from {company} will reply to you here shortly.',
}
