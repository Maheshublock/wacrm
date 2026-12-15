import type { Metadata } from "next";
import { LegalPage, Section, V } from "@/components/legal/legal-page";
import { LEGAL } from "@/lib/legal";

export const metadata: Metadata = { title: `Refund Policy · ${LEGAL.productName}` };

export default function RefundPolicyPage() {
  return (
    <LegalPage
      title="Refund and Cancellation Policy"
      intro={
        <p>
          How cancellations and refunds work for {LEGAL.productName} subscriptions sold by{" "}
          <V>{LEGAL.companyName}</V>.
        </p>
      }
    >
      <Section title="Free trial">
        <p>
          New accounts may try paid features free for {LEGAL.trialDays} days. You are not charged
          during the trial, and no card is needed to start it.
        </p>
      </Section>

      <Section title="Cancelling">
        <p>
          You can cancel at any time from your account&apos;s billing settings or by emailing{" "}
          <V>{LEGAL.email}</V>. Your plan stays active until the end of the period you have
          already paid for, and is not renewed after that.
        </p>
      </Section>

      <Section title="Refunds">
        <ul>
          <li><strong>Monthly plans</strong>: payments are not refunded for a partly used month.</li>
          <li><strong>Yearly plans</strong>: if you cancel within 14 days of the first yearly payment, you get a full refund. After that, the plan runs to the end of the year without a refund.</li>
          <li><strong>Charged by mistake</strong>: if you were charged twice or after cancelling, we refund the extra charge in full.</li>
          <li><strong>Service problems</strong>: if the service was unavailable for a long period because of a fault on our side, contact us and we will offer a fair credit or refund.</li>
        </ul>
      </Section>

      <Section title="What we cannot refund">
        <ul>
          <li>Meta&apos;s WhatsApp message fees, which Meta charges to your own Meta account.</li>
          <li>AI usage billed by your own AI provider when you use your own API key.</li>
        </ul>
      </Section>

      <Section title="How refunds are paid">
        <p>
          Approved refunds go back to the original payment method within 7–10 working days.
          Email <V>{LEGAL.email}</V> with your account email and payment details to request one.
        </p>
      </Section>
    </LegalPage>
  );
}
