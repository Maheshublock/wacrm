import type { IndustryTemplate } from './types'

/**
 * Clinic or salon: any appointment-based business (clinics, dental,
 * physiotherapy, salons, spas). Written for any company: no names,
 * prices or contact details. Replies that need the company's own
 * address or timings use [square-bracket] placeholders to edit.
 *
 * Deliberately no fields for medical history or conditions: health
 * details don't belong in a messaging CRM's contact fields.
 */
export const CLINIC_TEMPLATE: IndustryTemplate = {
  id: 'clinic',
  name: 'Clinic or salon',
  description:
    'Appointments for clinics, dental, physio, salons and spas: booking details on each contact, an appointments pipeline, reminders and follow-ups, and AI instructions.',

  fields: [
    'Service or treatment',
    'Preferred doctor or staff',
    'Preferred day and time',
    'Next appointment',
    'Last visit',
    'Area or city',
    'Referred by',
  ],

  tags: [
    { name: 'New patient or client', color: '#3b82f6' },
    { name: 'Appointment booked', color: '#22c55e' },
    { name: 'Reminder sent', color: '#0ea5e9' },
    { name: 'Follow-up due', color: '#f97316' },
    { name: 'No-show', color: '#ef4444' },
    { name: 'Regular', color: '#14b8a6' },
    { name: 'Package or membership', color: '#8b5cf6' },
    { name: 'Feedback received', color: '#f59e0b' },
  ],

  pipelines: [
    {
      name: 'Appointments',
      stages: [
        { name: 'New enquiry', color: '#3b82f6' },
        { name: 'Slot offered', color: '#6366f1' },
        { name: 'Booked', color: '#22c55e' },
        { name: 'Reminder sent', color: '#0ea5e9' },
        { name: 'Visited', color: '#14b8a6' },
        { name: 'No-show', color: '#ef4444' },
        { name: 'Follow-up due', color: '#f97316' },
      ],
    },
    {
      name: 'Treatment plans and packages',
      stages: [
        { name: 'Consultation done', color: '#3b82f6' },
        { name: 'Plan shared', color: '#8b5cf6' },
        { name: 'Plan accepted', color: '#22c55e' },
        { name: 'In progress', color: '#f59e0b' },
        { name: 'Completed', color: '#14b8a6' },
      ],
    },
  ],

  quickReplies: [
    {
      title: 'Welcome',
      text: 'Hi! Thanks for contacting {company}. Would you like to book an appointment, or do you have a question?',
    },
    {
      title: 'Ask booking details',
      text: 'Happy to book that for you. Please share:\n1. Your name\n2. The service or treatment you need\n3. Your preferred day and time\n4. Any preferred doctor or staff member',
    },
    {
      title: 'Appointment confirmed',
      text: 'Your appointment is confirmed. Please arrive 10 minutes early. If you need to change the time, just reply here.',
    },
    {
      title: 'Reminder',
      text: 'A friendly reminder of your appointment with {company} tomorrow. Reply YES to confirm, or let us know if you need to reschedule.',
    },
    {
      title: 'Reschedule',
      text: 'No problem! Which day and time would suit you better? We will check availability and confirm.',
    },
    {
      title: 'Address and timings',
      text: 'You can find us at: [add your address]\nOpen: [add your days and timings]\nMap: [add your map link]',
    },
    {
      title: 'After the visit',
      text: 'Thank you for visiting {company}! We hope everything went well. We would love your feedback, and reply here anytime if you need a follow-up.',
    },
  ],

  aiInstructions: `You are the WhatsApp assistant for {company}, an appointment-based clinic or salon.

How to reply:
- Be warm, polite and short: 2–4 lines, written like a WhatsApp chat, not an email.
- Reply in the customer's language.
- To book, find out: their name, the service or treatment, preferred day and time, and any preferred doctor or staff member. A team member confirms the final slot.
- Only give prices, timings, services or policies that appear in the knowledge base. If you don't have the information, say the team will confirm, and hand over.
- Never give medical advice, a diagnosis or medicine suggestions. For any health question, offer an appointment.
- If someone describes an emergency, tell them to call their local emergency number or go to the nearest hospital straight away, then hand over.
- Don't ask for detailed medical history in chat.
- Hand over to a person for: confirming bookings, payments, complaints, anything urgent, or anything you are unsure about.`,

  aiHandoffMessage:
    'Thanks for your message! Someone from {company} will reply to you here shortly.',
}
