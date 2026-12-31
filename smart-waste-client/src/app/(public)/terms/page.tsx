import { PageHeader } from '@/components/shared/page-header';

export const metadata = { title: 'Terms and Conditions' };

export default function TermsPage() {
  return (
    <div className="container space-y-8 py-12 sm:py-16">
      <PageHeader
        eyebrow="Using the service"
        title="Terms and Conditions"
        description="The basic terms for requesting waste collection and using VerdantWaste."
      />
      <div className="surface-card mx-auto max-w-3xl space-y-6 rounded-2xl border p-6 text-sm leading-7 text-muted-foreground sm:p-8">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-foreground">Accounts and requests</h2>
          <p>Provide accurate account, address and pickup information. Submitting a request does not confirm collection; an administrator reviews it and an operator confirms the schedule.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-foreground">Collection and charges</h2>
          <p>Displayed estimates are based on the weight entered by the customer. The final charge is calculated from the weight recorded at collection and the saved category prices. Payment is processed through SSLCommerz.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-foreground">Cancellation and processing</h2>
          <p>Customers may cancel requests while they are requested, approved or scheduled. After collection, the request proceeds through payment and recycling processing. The platform records each status change.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-foreground">Service availability</h2>
          <p>Pickup availability depends on active service areas, categories and operator schedules. For questions about a request, contact support@verdantwaste.example.</p>
        </section>
      </div>
    </div>
  );
}
