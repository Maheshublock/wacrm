import type { Metadata } from "next";
import { LegalPage, Section, V } from "@/components/legal/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: `Terms of Service · ${LEGAL.productName}` };

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      intro={
        <p>
          These terms are an agreement between <V>{LEGAL.companyName}</V> (&quot;we&quot;) and the
          business that signs up for {LEGAL.productName} (&quot;you&quot;). By creating an account
          or using the service, you agree to them.
        </p>
      }
    >
      <Section title="1. The service">
        <p>
          {LEGAL.productName} is a software service for managing customer conversations on
          WhatsApp: a shared inbox, contacts, pipelines, broadcasts, automations, flows and an
          optional AI assistant. You can brand it with your own name, logo and colours.
        </p>
      </Section>

      <Section title="2. Your account">
        <ul>
          <li>You must be a business or a person acting for a business, and at least 18 years old.</li>
          <li>Keep your login details safe. You are responsible for what happens in your account, including the actions of team members you invite.</li>
          <li>Give accurate information and keep it up to date.</li>
        </ul>
      </Section>

      <Section title="3. WhatsApp and Meta">
        <ul>
          <li>You connect your own WhatsApp Business account. Your use of WhatsApp is also governed by Meta&apos;s WhatsApp Business terms and policies, including the Business Messaging Policy.</li>
          <li>Meta charges its message fees directly to your Meta account. Those fees are not part of our subscription.</li>
          <li>You must have your contacts&apos; permission (opt-in) before you message them, and you must honour opt-out requests.</li>
          <li>If Meta limits, suspends or bans your number, we cannot reverse that decision.</li>
        </ul>
      </Section>

      <Section title="4. Acceptable use">
        <p>You must not use the service to:</p>
        <ul>
          <li>send spam, or messages to people who have not agreed to hear from you;</li>
          <li>send anything illegal, fraudulent, abusive, or that infringes someone else&apos;s rights;</li>
          <li>collect sensitive personal data you have no lawful reason to collect;</li>
          <li>try to break, overload, copy or reverse-engineer the service, or access other accounts.</li>
        </ul>
        <p>We may suspend an account that breaks these rules, and will tell you why when we can.</p>
      </Section>

      <Section title="5. AI features">
        <ul>
          <li>The AI assistant uses an AI provider you choose. When you use your own API key, that provider&apos;s terms and charges also apply to you.</li>
          <li>AI replies can be wrong. You are responsible for the instructions and knowledge you give it and for replies sent to your customers. Use the draft mode or the AI/Human switch when you need to check replies first.</li>
        </ul>
      </Section>

      <Section title="6. Your data">
        <p>
          You own the data you put into the service, including your contacts and conversations.
          We process it only to provide the service, as described in our{" "}
          <a href="/privacy" className="text-primary underline">Privacy Policy</a>. You can export
          or delete it at any time.
        </p>
      </Section>

      <Section title="7. Plans, payment and cancellation">
        <ul>
          <li>Paid plans are billed in advance, monthly or yearly, and renew automatically until you cancel.</li>
          <li>New accounts may get a free trial of {LEGAL.trialDays} days. If you don&apos;t choose a paid plan by the end of the trial, paid features stop.</li>
          <li>Prices exclude GST and other taxes, which are added where they apply.</li>
          <li>You can cancel at any time; your plan stays active until the end of the period you paid for. Refunds follow our <a href="/refund-policy" className="text-primary underline">Refund Policy</a>.</li>
          <li>If a payment fails, we may limit the account after a reasonable notice period.</li>
        </ul>
      </Section>

      <Section title="8. Availability and changes">
        <p>
          We work to keep the service available and secure, but we cannot promise it will never be
          interrupted. We may improve or change features; if a change removes something important
          you pay for, we will tell you in advance.
        </p>
      </Section>

      <Section title="9. Liability">
        <p>
          The service is provided &quot;as is&quot;. To the extent the law allows, we are not liable
          for indirect or consequential losses, such as lost profits or lost business, and our total
          liability is limited to the fees you paid us in the 12 months before the claim.
        </p>
      </Section>

      <Section title="10. Ending the agreement">
        <p>
          You may close your account at any time. We may end or suspend the service for a serious
          breach of these terms. After closing, you have 30 days to export your data before it is
          deleted.
        </p>
      </Section>

      <Section title="11. Law and disputes">
        <p>
          These terms are governed by the laws of India. Disputes go to the courts of{" "}
          <V>{LEGAL.jurisdiction}</V>.
        </p>
      </Section>

      <Section title="12. Changes to these terms">
        <p>
          We may update these terms. For important changes we will tell you by email or in the app
          at least 15 days before they apply.
        </p>
      </Section>
    </LegalPage>
  );
}
