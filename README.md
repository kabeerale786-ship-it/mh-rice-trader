# M.H Rice Trader — Next.js + Supabase starter

Mobile-responsive starter for a rice trading management system. Inventory quantities are standardized to **KG**; transaction prices are PKR.

## Included
- Next.js dashboard with live sales, purchase, receivable, payable and stock summaries
- Supabase email/password sign-in
- Customer and supplier management
- Purchase and sales invoice entry with KG quantities and paid/outstanding amounts
- Cash and bank accounts with receipt/payment entries
- Stock-by-product view derived from purchase and sale items
- Date-filtered transaction reports
- Rice product/variety management

## Setup
1. Install Node.js 20+.
2. Create a Supabase project.
3. In Supabase SQL Editor, run the repository-root `schema.sql` file.
4. Copy `.env.example` to `.env.local` and fill in the Project URL and anon/public key.
5. Create the first user in Supabase Authentication > Users. Add the matching profile row in `public.profiles` with role `admin`.
6. Run `npm install`, then `npm run dev`.
7. Push this folder to GitHub and import it into Vercel; add the same environment variables in Vercel.

## Important production limitations
This is an actively developed business app, not yet a fully audited accounting system. Cash/bank entries are currently manual and are not automatically allocated against invoice balances. Invoice printing, CSV/PDF exports, edit/delete workflows for posted transactions, audit logs, backup/restore testing, atomic database posting, and strict role-specific RLS policies still need implementation and testing. The current authenticated-table policies are broad for initial development; tighten them before using sensitive multi-user production data. Never expose a Supabase service-role key in browser code.
