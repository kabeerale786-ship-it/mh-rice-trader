# M.H Rice Trader — Next.js + Supabase starter

Mobile-responsive starter for a rice trading management system. Inventory quantities are standardized to **KG**; transaction prices are PKR.

## Included
- Next.js dashboard UI and responsive navigation
- Supabase email/password sign-in shell
- SQL schema for team profiles/roles, customers and suppliers, rice products, purchases, sales, item quantities, cash/bank entries
- Stock-by-product and party-balance views

## Setup
1. Install Node.js 20+.
2. Create a Supabase project.
3. In Supabase SQL Editor, run `supabase/schema.sql`.
4. Copy `.env.example` to `.env.local` and fill in the Project URL and anon/public key.
5. Create the first user in Supabase Authentication > Users. Add the matching profile row in `public.profiles` with role `admin`.
6. Run `npm install`, then `npm run dev`.
7. Push this folder to GitHub and import it into Vercel; add the same environment variables in Vercel.

## Important production work still required
This is an initial deployable starter, not a completed accounting system. Before using real business data, implement and test transaction-entry forms, atomic posting/rollback, receipt/payment allocation, invoice printing, report filters/exports, audit logs, backups, and strict role-specific RLS policies. Current authenticated-table policies are intentionally broad for initial development and must be tightened before production. Do not expose a Supabase service-role key in browser code.
