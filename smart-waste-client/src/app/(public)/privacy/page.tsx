import { PageHeader } from '@/components/shared/page-header';

export const metadata = { title: 'Privacy Policy' };

export default function PrivacyPolicyPage() {
  return (
    <div className="container space-y-8 py-12 sm:py-16">
      <PageHeader
        eyebrow="Your information"
        title="Privacy Policy"
        description="How VerdantWaste uses information needed to provide collection and recycling services."
      />
      <div className="surface-card mx-auto max-w-3xl space-y-6 rounded-2xl border p-6 text-sm leading-7 text-muted-foreground sm:p-8">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-foreground">Information we use</h2>
          <p>We use account details, contact information, pickup addresses, request details, uploaded images and service history to manage accounts and provide collection services.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-foreground">How information is used</h2>
          <p>Information is used to schedule and track pickups, calculate collection charges, record recycling outcomes, send account notifications and support the platform.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-foreground">Service providers</h2>
          <p>Sign-in, payment, image storage and assistant features may send the information needed for those actions to Better Auth or Google, SSLCommerz, Cloudinary and Google Gemini. Payment card details are handled by SSLCommerz.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-foreground">Retention and questions</h2>
          <p>Request and payment records are retained as needed to operate the service and preserve collection history. For privacy questions or account requests, contact support@verdantwaste.example.</p>
        </section>
      </div>
    </div>
  );
}
