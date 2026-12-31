import Link from 'next/link';
import { Mail, MapPin, Phone, Recycle } from 'lucide-react';
import { Brand } from './brand';

export function Footer() {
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
            <li><Link href="/categories" className="hover:text-white">Waste Categories</Link></li>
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
