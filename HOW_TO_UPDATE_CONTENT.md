# Updating the website

Open `/admin` after [connecting Supabase](SUPABASE_SETUP.md). Content edits go live through the database when saved. A newly opened public page retrieves current records. An already-open page refetches on focus or approximately once per minute.

| Change | Where to go |
| --- | --- |
| Homepage photo, wordmark, Pinky's portrait or studio interior | Upload a published photograph in Photo management. Choose it in Website settings and save. |
| Uploaded gallery photographs, alternative text, translations or Instagram links | Photo management → Add photographs or Edit / replace |
| Instagram-hosted photos or Reels without uploading the media to Supabase | Add photographs / Add videos → choose **Instagram post or Reel**, then paste the public post URL |
| Uploaded MP4, WebM or thumbnail | Video management → Add videos or Edit / replace |
| Gallery position, category sequence or homepage highlights | Display order. Featured visibility and maximum count are in Website settings. |
| Service name, price, availability or new service | Services & pricing. Clear visibility to remove a service from the public catalogue. |
| WhatsApp, Instagram, address, email, phone or opening hours | Website settings |
| Bridal packages and genuine customer reviews | Bridal packages or Testimonials. Enable visibility after review. |

The default editorial photographs illustrate the website design. The customer portfolio starts empty. Replacing the hero in Website settings supersedes the introductory artwork. The supplied owner portrait is the initial About image. Use approved client images in portfolio categories.

Instagram embeds require a public post or Reel with website embedding allowed. The embedded content loads from Instagram, and visitors can open the original post there. Instagram-sourced items do not require a separate photo or video file in Supabase Storage.

For worked examples, see the [owner guide](ADMIN_USER_GUIDE.md). For local startup use the [README](README.md). For a first build and hosting settings use the [deployment guide](DEPLOYMENT_GUIDE.md).
