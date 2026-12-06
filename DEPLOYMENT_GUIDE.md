# Hosting the website

1. Complete [Supabase setup](SUPABASE_SETUP.md) first. Confirm the actual domain and owner account with the business.
2. On Vercel select the directory containing `package.json` as the project root. Use the Vite preset, `npm ci` to install, `npm run build` to build, and `dist` as output. Use Node 22.12+.
3. Set the project URL and publishable key from `.env.example` in the correct hosting environment. A change to these build variables requires a new build. Ordinary studio edits use the connected CMS.
4. Set `VITE_SITE_ORIGIN` to the real public HTTPS origin to generate the public sitemap and canonical URLs. Leave it empty for a private preview.
5. Set the Supabase Site URL, exact recovery redirect, and SMTP sender for that environment. Test the delivered email and MFA on the final domain.
6. Build and deploy. Visit a deep link directly and refresh it. Check `/gallery`, `/services/hair`, `/admin` and `/admin/photos/new`. Vercel reads `vercel.json`. Hosts supporting Netlify-style fallback read `public/_redirects`. Other hosts should serve real assets first and rewrite application routes to `index.html`.
7. Verify both public languages and a complete draft → preview → publish → unpublish cycle on the connected site. Website bookings open a WhatsApp draft and require confirmation from the studio.

Check Supabase project usage and the host's usage dashboard before launch. Stored photos, thumbnails and videos use object storage. Playback and image delivery consume bandwidth. Plan-specific storage, upload limits, egress, function invocation and backup allowances can change. Compress videos, remove unused objects, or choose Reel links when appropriate. A hosting or storage upgrade requires the owner's decision.

The form defaults to 12 MiB for images and 50 MiB for videos. Match the form limits, bucket limits and the project's global limit. To increase beyond these defaults, update the configured ceilings in `src/admin/uploads.ts`, use a versioned migration for bucket changes, and set the provider's actual limits before changing the displayed allowance.
