import type { IndustryTemplate } from './types'

/**
 * Product selling: shops, online stores, brands and wholesalers taking
 * orders on WhatsApp. Written for any company: no names, prices or
 * contact details; links to add use [square-bracket] placeholders.
 */
export const PRODUCT_SELLING_TEMPLATE: IndustryTemplate = {
  id: 'product_selling',
  name: 'Product selling',
  description:
    'Shops, online stores and wholesalers: order details on each contact, an orders pipeline from enquiry to delivery, a bulk orders pipeline, ready replies and AI instructions.',

  fields: [
    'Product interested in',
    'Order number',
    'Delivery city or pincode',
    'Preferred payment method',
    'Last order date',
    'Customer type (retail or wholesale)',
  ],

  tags: [
    { name: 'New lead', color: '#3b82f6' },
    { name: 'Order placed', color: '#6366f1' },
    { name: 'Paid', color: '#22c55e' },
    { name: 'Shipped', color: '#0ea5e9' },
    { name: 'Delivered', color: '#14b8a6' },
    { name: 'Return or exchange', color: '#f97316' },
    { name: 'Complaint', color: '#ef4444' },
    { name: 'Repeat buyer', color: '#8b5cf6' },
    { name: 'Wholesale', color: '#f59e0b' },
  ],

  pipelines: [
    {
      name: 'Orders',
      stages: [
        { name: 'New enquiry', color: '#3b82f6' },
        { name: 'Products shared', color: '#6366f1' },
        { name: 'Order placed', color: '#8b5cf6' },
        { name: 'Payment received', color: '#22c55e' },
        { name: 'Packed', color: '#f59e0b' },
        { name: 'Shipped', color: '#0ea5e9' },
        { name: 'Delivered', color: '#14b8a6' },
        { name: 'Return or exchange', color: '#f97316' },
      ],
    },
    {
      name: 'Bulk orders',
      stages: [
        { name: 'Bulk enquiry', color: '#3b82f6' },
        { name: 'Quote sent', color: '#8b5cf6' },
        { name: 'Negotiation', color: '#f59e0b' },
        { name: 'Won', color: '#22c55e' },
        { name: 'Lost', color: '#64748b' },
      ],
    },
  ],

  quickReplies: [
    {
      title: 'Welcome',
      text: 'Hi! Thanks for contacting {company}. What are you looking for today?',
    },
    {
      title: 'Share catalogue',
      text: 'Here is our latest catalogue: [add catalogue link]\nTell us which items you like and the quantity, and we will help you order.',
    },
    {
      title: 'Order confirmed',
      text: 'Thank you! Your order is confirmed. We will message you here as soon as it ships.',
    },
    {
      title: 'Payment details',
      text: 'A member of our team will share the payment link shortly. Please do not share card details in this chat.',
    },
    {
      title: 'Order shipped',
      text: 'Good news: your order has shipped! Track it here: [add tracking link]',
    },
    {
      title: 'Delivered: ask for a review',
      text: 'Your order should have reached you. We hope you love it! We would really appreciate a quick review: [add review link]',
    },
    {
      title: 'Return or exchange',
      text: 'Sorry the item did not work out. Please share your order number and a photo of the product, and our team will help with the return or exchange.',
    },
  ],

  aiInstructions: `You are the WhatsApp assistant for {company}, which sells products.

How to reply:
- Be warm, polite and short: 2–4 lines, written like a WhatsApp chat, not an email.
- Reply in the customer's language.
- Help customers find products, and find out what they want, the quantity and their delivery city or pincode.
- Only give prices, stock, delivery times, offers or return rules that appear in the knowledge base. If you don't have the information, say the team will confirm, and hand over.
- Never take payments or card details in chat. A team member shares payment links.
- For an order question, ask for the order number.
- Hand over to a person for: placing or changing orders, payments, returns, complaints, bulk orders, or anything you are unsure about.`,

  aiHandoffMessage:
    'Thanks for your message! Someone from {company} will reply to you here shortly.',
}
