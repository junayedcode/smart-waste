import Link from 'next/link';
import { Mail, MapPin, Phone, Recycle } from 'lucide-react';
import { Brand } from './brand';
import { serverApiFetch } from '@/lib/server-api';
import type { Category } from '@/lib/types';

export async function Footer() {
  const categories = await serverApiFetch<Category[]>('/public/categories', { limit: 6 }).catch(() => [] as Category[]);
  return (
    <footer className="border-t border-forest-800 bg-forest-900 text-forest-100">
      <div className="container grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4 lg:gap-12 lg:py-16">
        <div className="space-y-4">
          <Brand light />
          <p className="max-w-xs text-sm leading-relaxed text-forest-100/75">
            Doorstep waste collection, transparent per-kg pricing and responsible recycling for homes and businesses.
          </p>
          <div className="flex items-center gap-2 text-xs text-forest-200">
            <Recycle className="h-4 w-4" /> Reducing waste, returning value to the planet.
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">Explore</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-forest-100/75">
            <li><Link href="/" className="hover:text-white">Home</Link></li>
            <li><Link href="/about" className="hover:text-white">About Us</Link></li>
            <li><Link href="/services" className="hover:text-white">Services</Link></li>
            <li><Link href="/waste-categories" className="hover:text-white">Waste Categories</Link></li>
          </ul>
          <h4 className="mt-6 text-sm font-semibold text-white">Categories</h4>
          <ul className="mt-3 space-y-2 text-sm text-forest-100/75">
            {(categories.length ? categories : []).slice(0,4).map((c) => (
              <li key={c._id}><Link href={`/waste-categories?category=${c.slug}`} className="hover:text-white">{c.name}</Link></li>
            ))}
            {categories.length === 0 && <li><Link href="/waste-categories" className="hover:text-white">View categories</Link></li>}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">Get started</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-forest-100/75">
            <li><Link href="/register" className="hover:text-white">Create a customer account</Link></li>
            <li><Link href="/login" className="hover:text-white">Log in</Link></li>
            <li><Link href="/dashboard/request-pickup" className="hover:text-white">Request a pickup</Link></li>
            <li><Link href="/dashboard/payments" className="hover:text-white">Payments & receipts</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-forest-100/75">
            <li className="flex items-start gap-2.5"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-forest-300" /> Active service areas listed on our Categories page</li>
            <li className="flex items-center gap-2.5"><Mail className="h-4 w-4 shrink-0 text-forest-300" /> support@verdantwaste.example</li>
            <li className="flex items-center gap-2.5"><Phone className="h-4 w-4 shrink-0 text-forest-300" /> +880 1700-000000</li>
          </ul>
          <div className="mt-5 flex items-center gap-3">
            <a href="https://www.facebook.com/" target="_blank" rel="noreferrer" aria-label="Facebook" className="rounded-md border border-white/15 p-2 text-forest-100/80 hover:bg-white/10 hover:text-white">
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true"><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46H15.2c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12Z"/></svg>
            </a>
            <a href="https://x.com/" target="_blank" rel="noreferrer" aria-label="X" className="rounded-md border border-white/15 p-2 text-forest-100/80 hover:bg-white/10 hover:text-white">
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            </a>
            <a href="https://www.linkedin.com/" target="_blank" rel="noreferrer" aria-label="LinkedIn" className="rounded-md border border-white/15 p-2 text-forest-100/80 hover:bg-white/10 hover:text-white">
              <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true"><path d="M20.45 20.45h-3.55v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.36V9h3.41v1.56h.05c.47-.9 1.64-1.85 3.37-1.85 3.61 0 4.28 2.37 4.28 5.45v6.29ZM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM3.56 20.45h3.56V9H3.56v11.45Z"/></svg>
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container flex flex-col items-center justify-between gap-2 py-5 text-xs text-forest-200/70 sm:flex-row">
          <p>© {new Date().getFullYear()} VerdantWaste. All rights reserved.</p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <Link href="/privacy" className="hover:text-white">Privacy Policy</Link>
              <Link href="/terms" className="hover:text-white">Terms and Conditions</Link>
              <p>Built for cleaner neighbourhoods and circular materials.</p>
            </div>
        </div>
      </div>
    </footer>
  );
}
