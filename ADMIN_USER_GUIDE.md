# Admin Studio owner guide

Open your website followed by `/admin` and sign in with your private owner account. Keep that address in your bookmarks. The business contact email and studio login are managed separately.

## Publish your first photograph

1. Choose **Photo management → Add photographs** and select a shared category. Choose **Uploaded photo** to send a file to Supabase, or choose **Instagram post or Reel** and paste a public Instagram URL in Media details. Instagram embeds must be allowed by the account and post. The Instagram option does not copy the media into Supabase.
2. For each item, set the English title, description, captions and alternative text. Uploaded photos have a local preview. Add Hindi translations where available; missing Hindi text uses the corresponding English field.
3. For uploaded photos, you can add a specific Instagram post link for the **View on Instagram** action. For Instagram-sourced items, the post is embedded directly in the public portfolio and its original Instagram link is available to visitors. Set position **1** to place the item first. A blank position appends new media or keeps the current position on edits.
4. Choose **Draft** for private review or **Published** to display it. Select **Featured** for homepage highlights. Click **Save item**. Each successful item in a batch is recorded separately. Retry processes the remaining items.
5. Open **View website → Gallery**. Only published items in active categories appear. Visitors can open the viewer or ask about the exact look on WhatsApp.

## Videos and Reels

Choose **Video management → Add videos**. Select **Uploaded video** for an MP4 or WebM file, or choose **Instagram post or Reel** and paste its public URL. Instagram-sourced items are embedded in the public portfolio and do not use Supabase media storage. For uploaded videos, MP4 with H.264 video and AAC audio offers broad compatibility. Export large recordings at 1080p or 720p on your phone. The upload form displays the limit before you choose files. Select a custom thumbnail or let the browser attempt to capture a frame.

Uploads show transferred bytes and progress. **Pause upload** stops the transfer. **Retry unsaved items** resumes a still-valid TUS session when the same browser, file and destination are available. Keep the original file available if you reopen the page. Browser support, local data removal and server upload-session expiry affect resumption.

## Categories, display order and publishing

- Use **Categories** to create a category with an English name and unique lowercase slug. Choose photo, video or both. Set its display position and optional cover. Deactivate it to hide its media publicly. Reassign every item before deleting a category.
- In **Display order**, choose the global photo sequence, global video sequence, homepage highlights or a category. Drag the grip, use keyboard drag controls, or use the movement buttons and numerical position. Preview the published subset. **Save changes** writes the complete sequence in one transaction.
- A category inherits global order until you save its own sequence. **Inherit global order** returns to the gallery sequence. **Reset to default** prepares oldest-first order. Save to apply it. If another editor changes the sequence, reload before ordering again.
- **Unpublish** returns media to draft. **Archive** hides it while retaining the file. Restore returns it to draft. Use **Edit / replace** to upload a replacement. Category, metadata and position persist unless you change them.
- Library selection supports bulk publishing, unpublishing, moving, featuring and archiving. Check the selected count before applying a bulk action. Permanent deletion needs an explicit confirmation and the database protects referenced assets.

## Prices, packages and reviews

In **Services & pricing**, search by name or category. Edit the English/Hindi text, duration, category, visibility and display position. Choose inquiry, fixed price, starting price or a range in rupees. Save and check the public catalogue. Hide a retired service to remove it from searches and the appointment form.

In **Bridal packages**, create an approved package, choose pricing or a custom quote, and enter one inclusion per line in the intended order. Optional services and Hindi lists have their own fields. Select a published cover photograph. Use **Visible on website** only when the offer is approved. Packages with visibility off remain drafts.

In **Testimonials**, enter a genuine review and any approved source link. Enable it only after obtaining permission. The public review section appears when there is published content.

## Branding, accounts and maintenance

- **Website settings** controls the logo, main photo, owner photo, studio image, introduction, contact information and homepage highlights. To add a new cover use the upload link, publish the photo and return to the settings tab. Save updates across the site.
- **Account settings** changes the login password, requests a recovery email, enrolls an authenticator and logs out. Use **Forgot Password** if the owner cannot sign in.
- **Activity log** shows what changed, the administrator ID and the time. **Dashboard → Clean unused files** removes queued obsolete objects and abandoned uploads older than 48 hours. Repeat for batches of 100.
- **Export** in the catalogue, libraries, categories, packages and settings saves business records. Photos and videos require a separate storage backup as described in [security and backups](SECURITY_DOCUMENTATION.md).
