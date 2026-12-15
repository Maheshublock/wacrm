import type { Metadata } from "next";
import { LegalPage, Section, V } from "@/components/legal/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: `Data Deletion · ${LEGAL.productName}` };

export default function DataDeletionPage() {
  return (
    <LegalPage
      title="Data Deletion Instructions"
      intro={
        <p>
          How to delete data held in {LEGAL.productName}, including data connected through Meta
          (Facebook and WhatsApp).
        </p>
      }
    >
      <Section title="If you are a business using the service">
        <ul>
          <li><strong>Delete a person&apos;s data</strong>: go to Contacts, open the contact and choose Delete. Their conversations and messages are deleted with them.</li>
          <li><strong>Disconnect WhatsApp</strong>: go to Settings → WhatsApp and remove the connection. This also removes the stored access token.</li>
          <li><strong>Close the whole account</strong>: email <V>{LEGAL.email}</V> from the account owner&apos;s email address. All the account&apos;s data is deleted within 30 days, except billing records we must keep by law.</li>
        </ul>
      </Section>

      <Section title="If you messaged a business that uses the service">
        <p>
          Your messages are held for that business. Ask the business to delete them, or email{" "}
          <V>{LEGAL.email}</V> with your WhatsApp number and the business name, and we will pass the
          request on and confirm when it is done.
        </p>
      </Section>

      <Section title="Removing access through Facebook">
        <p>
          You can also remove the app from your Facebook account: Settings &amp; privacy → Settings
          → Business integrations, select {LEGAL.productName}, and click Remove. Then email us as
          above if you want the data already stored to be deleted.
        </p>
      </Section>
    </LegalPage>
  );
}
