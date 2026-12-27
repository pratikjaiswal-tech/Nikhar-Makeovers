# Nikhar Makeovers search visibility

## A. Audit findings and risks

The project is a React and Vite site with public content supplied by Supabase and a bundled catalogue for local use. The live homepage and all 11 other public routes were opened on 27 December 2026. Each displayed an H1. The live category pages shared the generic title “Beauty services | Nikhar Makeovers”. The homepage showed 21 years of experience and establishment in 2016, matching separate project settings. These are owner-provided claims, and no independent evidence was supplied.

The live footer and bundled settings used the older Hotel Sun Palace and Indore address. The provided Maps link could not be resolved by the web reader, so the supplied address is treated as owner-provided. The site displayed 8 am to 8 pm. Maps hours and weekly closure remain unverified. The catalogue contains 26 makeup, 43 hair, 60 skin and beauty, and 39 other entries. Current availability still needs owner confirmation.

The previous metadata depended on JavaScript, canonical URLs depended on an environment setting, and the sitemap was conditional. Gallery and video pages can be thin when no portfolio entries are published. The source includes mobile breakpoints, visible focus styles and reduced-motion styles. A full visual accessibility and device audit remains outstanding.

## B. Implementation plan

Keep the existing routes, visual design and booking flow. Use the supplied location and listing name in visible business information, keep the brand name as Nikhar Makeovers, and avoid claiming an Indore service area. Generate HTML for the public routes at build time, with route-specific metadata, canonical links and matching business information. Keep booking and privacy out of the sitemap and return a not-found page for unknown routes.

## C. Page keyword map

| Page | Primary | Secondary | Long-tail | Intent |
| --- | --- | --- | --- | --- |
| Home | Nikhar Makeovers | Pinky Jaiswal, Nikhar herbal beauty parlour | Beauty parlour in Fatehabad Chandrawatiganj | Find the studio |
| About | Pinky Jaiswal makeup artist | Nikhar Makeovers owner | Meet Pinky Jaiswal in Chandrawatiganj | Learn about the artist |
| Services | Beauty services Chandrawatiganj | Women’s beauty services | Beauty parlour services in Fatehabad Chandrawatiganj | Compare services |
| Makeup | Makeup services | HD makeup, airbrush makeup | Party makeup in Chandrawatiganj | Choose a makeup look |
| Hair | Hair styling and care | Hair spa, hair colouring | Bridal hairstyling at Nikhar Makeovers | Choose hair services |
| Skin & Beauty | Skin and beauty care | Facials, waxing, threading | Facial services in Chandrawatiganj | Compare treatments |
| Other | Mehendi and draping | Nail art, saree draping | Bridal mehendi and outfit styling | Find finishing services |
| Bridal | Bridal makeup Chandrawatiganj | Bridal hairstyling, paid makeup trial | Bridal makeup in Fatehabad Chandrawatiganj | Discuss wedding plans |
| Gallery | Nikhar Makeovers gallery | Makeup photos | Explore studio makeup looks | View work |
| Videos | Nikhar Makeovers videos | Beauty styling videos | View makeup videos on Instagram | Watch work |
| Contact | Nikhar Makeovers address | Studio phone, directions | Dharmat Road Fatehabad Chandrawatiganj | Visit or contact |
| Booking | Beauty appointment inquiry | WhatsApp booking | Request a bridal appointment | Request a time |
| Privacy | Privacy information | WhatsApp inquiries | Website privacy information | Understand data handling |

Use Indore only after the owner confirms the business location or service area. Avoid separate locality pages and unsupported “near me” claims. Booking and privacy are available to visitors and excluded from the sitemap.

## D. Changes

- `src/data/seo.json` and `src/seo.ts` centralise page metadata, canonical origin and business structured data.
- `src/public/PublicSite.tsx` updates metadata on navigation and uses the supplied address for the old saved address until the content migration is applied.
- `src/public/StudioPages.tsx` shows the Maps listing name and identifies Pinky Jaiswal on the About page.
- `src/data/initial.json`, `supabase/seed.sql` and `supabase/migrations/202612270001_local_seo_content.sql` update public location content.
- `scripts/prerender.mjs`, `package.json` and `vercel.json` generate and serve public HTML, a sitemap, robots directives and a not-found page. `scripts/check-seo.mjs` checks the generated output.
- `public/robots.txt` includes the sitemap location for source deployments.

## E. Verification

TypeScript and Vite production compilation passed. The prerender script generated all public routes. The SEO check validated one H1, a canonical, description and parseable BeautySalon JSON-LD per route, with ten URLs in the sitemap. Re-run after any changes with `npx tsc --noEmit`, `npx vite build`, `node scripts/prerender.mjs` and `node scripts/check-seo.mjs`.

The live site was inspected before deployment. These changes and the Supabase migration have not been deployed. The generated pages use the bundled content at build time and the browser loads current Supabase content afterwards. Rebuild after changing public content that should appear in initial HTML. Live response status, redirects, search indexing, Maps details, mobile visuals and external booking delivery require checks after deployment. No ranking or rich-result outcome is guaranteed.

## F. Off-page checklist

1. The owner should review the Google Business Profile name, address, phone, category, hours and website link. Suggested primary category is Beauty parlour or Beauty salon, depending on available regional categories. Consider Makeup artist as a secondary category if available and accurate. Add bridal or hair categories only if offered and listed by Google.
2. Keep the same verified contact details on relevant local directories. Link the website and Instagram in their respective profiles where supported.
3. Publish genuine studio, artist and work photos with permission and accurate captions. Share useful bridal preparation and styling content.
4. Ask real customers for honest feedback without incentives or pressure. A sample request is “Thank you for visiting Nikhar Makeovers. If you would like to share your experience, we would appreciate an honest review.”
5. Respond to positive reviews with a specific thank-you. For concerns, acknowledge the feedback politely and offer a private conversation without sharing personal details.
6. Seek genuine local partnerships and relevant community mentions. Avoid paid link schemes, mass listings and fabricated reviews.
7. Monthly, review Search Console impressions, clicks and indexed pages, Business Profile interactions and analytics if already configured. Track trends and check contact details. External profile changes require owner access.

## G. Owner confirmations

- Confirm whether Hotel Sun Palace is a valid landmark before restoring it.
- Confirm 8 am to 8 pm, weekly closure and the hours shown on Maps.
- Confirm which catalogue services are currently available, prices and booking options.
- Confirm paid trials, bridal venue makeup and whether any services for men are offered. The project describes women’s services and bridal venue bookings only.
- Confirm whether Indore is an accurate location or service area. The supplied postal address does not include Indore.
- Confirm the listing name, Maps pin and postal spelling directly in the Business Profile. Confirm the 21-year experience claim and 2016 establishment date periodically.
- Confirm that the owner photograph and any portfolio images are genuine and approved for publication.
