import type { Metadata } from "next";
import { LegalPage, Section, V } from "@/components/legal/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: `Privacy Policy · ${LEGAL.productName}` };

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      intro={
        <p>
          This policy explains what personal data <V>{LEGAL.companyName}</V> handles when you use{" "}
          {LEGAL.productName}, why, and the choices you have. It is written to meet India&apos;s
          Digital Personal Data Protection Act, 2023 and the Information Technology Act, 2000.
        </p>
      }
    >
      <Section title="1. Two kinds of data">
        <ul>
          <li>
            <strong>Account data</strong>: about the businesses that sign up and their team members.
            We decide how this is used, so we are responsible for it.
          </li>
          <li>
            <strong>Customer data</strong>: the contacts, WhatsApp messages, notes and deals a
            business stores in its account. The business decides how this is used (it is the
            Data Fiduciary); we only process it on the business&apos;s behalf to run the service.
            Questions about it should go to that business first.
          </li>
        </ul>
      </Section>

      <Section title="2. What we collect">
        <ul>
          <li>Account details: name, email, phone, company name, role, and your branding settings.</li>
          <li>WhatsApp connection details: phone number ID, business account ID and access token (stored encrypted).</li>
          <li>Content of the account: contacts, messages, media, tags, notes, deals, templates, automations and AI settings.</li>
          <li>Billing details when paid plans are used. Card payments are handled by our payment provider; we do not store card numbers.</li>
          <li>Technical data: log-in sessions, IP address, browser type and error logs, used for security and to fix problems.</li>
        </ul>
      </Section>

      <Section title="3. Why we use it">
        <ul>
          <li>To provide the service: send and receive WhatsApp messages, store conversations, run automations and AI replies.</li>
          <li>To keep accounts secure and prevent misuse.</li>
          <li>To bill paid plans and meet tax and legal duties.</li>
          <li>To support you and tell you about important changes.</li>
        </ul>
        <p>We do not sell personal data, and we do not use customer data to advertise to anyone.</p>
      </Section>

      <Section title="4. Who we share it with">
        <p>Only with service providers needed to run the product, each bound to protect the data:</p>
        <ul>
          <li><strong>Meta (WhatsApp Business Platform)</strong>: to send and receive messages.</li>
          <li><strong>Supabase</strong>: database and file storage (Mumbai, India region).</li>
          <li><strong>Vercel</strong>: hosting of the web application.</li>
          <li><strong>AI providers</strong> (such as OpenAI, Anthropic or Google), only if a business turns on the AI assistant: the relevant conversation text is sent to the provider that business chose.</li>
          <li><strong>Payment providers</strong> (such as Razorpay or Stripe), for paid plans.</li>
        </ul>
        <p>
          Some providers may process data outside India. We may also share data when the law
          requires it.
        </p>
      </Section>

      <Section title="5. How long we keep it">
        <p>
          We keep data while the account is active. When an account is closed, its data is deleted
          within 30 days, except billing records we must keep by law. A business can delete
          any contact, with its conversations, at any time.
        </p>
      </Section>

      <Section title="6. Security">
        <p>
          Data is sent over encrypted connections, each business&apos;s data is kept separate by
          database access rules, and secrets such as access tokens and AI keys are stored encrypted.
        </p>
      </Section>

      <Section title="7. Your rights">
        <p>
          You can ask to see, correct or delete your personal data, withdraw consent, or
          nominate someone to act for you. Email <V>{LEGAL.email}</V>. If you are a contact of a
          business that uses {LEGAL.productName}, you can also ask that business directly, and you
          can stop its WhatsApp messages by replying STOP or blocking the number.
        </p>
      </Section>

      <Section title="8. Grievance Officer">
        <p>
          <V>{LEGAL.grievanceOfficer}</V>, <V>{LEGAL.companyName}</V>, <V>{LEGAL.address}</V>.
          Email: <V>{LEGAL.grievanceEmail}</V>. We reply within 30 days. If you are not satisfied,
          you may complain to the Data Protection Board of India.
        </p>
      </Section>

      <Section title="9. Cookies">
        <p>
          We use only the cookies needed to keep you logged in and the app working. We do not use
          advertising cookies.
        </p>
      </Section>

      <Section title="10. Children">
        <p>The service is for businesses and is not meant for anyone under 18.</p>
      </Section>

      <Section title="11. Changes">
        <p>
          We will post changes on this page and update the date at the top. For important changes
          we will also tell account owners by email or in the app.
        </p>
      </Section>
    </LegalPage>
  );
}
