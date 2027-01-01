# Sahod (Next.js + Supabase)
1. Run `supabase/schema.sql` in the Supabase SQL Editor.
2. Set up Google sign-in (client ID and secret go in the Supabase dashboard).
3. Copy `.env.example` to `.env.local` and fill it in. Then `npm i`, `npm run dev`. Tests: `npm test`.
4. Add the same two variables in Vercel, then `vercel --prod`.
To do: notifications while the app is closed.
