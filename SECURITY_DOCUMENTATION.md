# Access, file lifecycle and backups

## Authorisation

Supabase Auth handles credentials, sessions, email recovery and TOTP. The browser has the project's publishable key. RLS checks the signed-in user's ID against an active row in `admin_profiles`. Verified authenticator enrollment also requires an AAL2 session. Profile attributes and client-controlled Auth metadata cannot assign a role. Only a trusted database administrator provisions owner profiles. Route guards, absence of public admin links and crawler exclusions supplement the database controls.

The public data client has a separate anonymous session configuration, including when the same browser has Admin Studio open. Public policies filter drafts, archives, inactive categories, hidden prices, unpublished packages and reviews. Application audit rows are written by triggers or the authorised reorder RPC. Ordinary clients have no audit-write grants. Security-definer routines use fixed search paths and explicit execution grants.

## Storage and signed URLs

Four buckets are private. Upload policies require an administrator, an approved bucket and an appropriate UUID-based object path. Bucket policies apply MIME/size limits. Client validation checks magic bytes and filenames, decodes and re-encodes images, and generates previews. The application assigns object names. Storage MIME filtering and browser checks do not constitute server-side malware scanning.

The public `media-url` function accepts an item ID and a thumbnail flag. It selects the row as an anonymous caller, derives the bucket and path from that row and signs for **120 seconds**. Drafts, archives and hidden categories fail the public lookup. The browser cannot choose a storage path or lifetime. Private previews use the owner's authenticated Storage access. The server credential exists only in the function runtime.

Unpublishing blocks new public signatures after the database commit. Existing signatures stay usable until expiry. A previously downloaded copy remains with its recipient. Storage uploads specify zero cache lifetime. Delivery metadata is sent with no-store. See [Supabase signed URL behaviour](https://supabase.com/docs/guides/storage/serving/downloads).

## Ordering and replacement

Media changes and reorders share a transaction-scoped advisory lock. A reorder supplies the original sequence and the full proposed permutation. The database rejects stale or invalid input. Unique scope/position constraints are deferred until commit. Saving a new file and its numerical display position updates the metadata and ordering in the same database transaction.

Replacement uploads a unique object before the metadata commit. Optimistic timestamps reject stale edits. A transaction trigger queues obsolete paths only after the reference changes. Foreign keys prevent permanent deletion of used hero/cover assets. The cleanup function checks administrator authorisation, records retired paths, then uses the Storage API to delete objects. The queue retains retryable work after a storage error. It discovers unreferenced uploads after 48 hours. Use **Clean unused files** periodically. Removed names are retired to prevent racing edits from reattaching them.

## Backups and recovery

Use the owner dashboard's CSV/JSON exports for human-readable copies of services, categories, media metadata, packages and approved settings. For a recoverable project backup:

1. Record the application version, migrations, configuration and Edge Function source. Back up the database using the linked Supabase CLI's `db dump` workflow or provider-managed database backups. Keep role, schema and data exports securely off-site and outside the frontend project. Check whether the chosen dump includes the Auth and Storage metadata needed for the intended recovery.
2. Copy the actual objects from every private bucket into separate protected backup storage with the Supabase Storage API or its S3-compatible interface. Preserve exact bucket names and object paths. Use credentials only on a trusted workstation.
3. Retain dated database and object snapshots together. Test restoration in a separate project. Restore object bytes as well as the corresponding rows, verify owner profiles against restored Auth user IDs, redeploy the functions, and check published and draft access.
4. Verify the project's actual backup schedule, retention and point-in-time recovery entitlement in the provider dashboard. Database backup coverage varies by plan. Object bytes require their own backup. [Supabase database backups](https://supabase.com/docs/guides/platform/backups) · [CLI backup and restore](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)

The public booking form constructs a message in the browser. It stores no appointment history or customer phone list in the database. Visitors review and send their own message in WhatsApp. Studio owners should publish identifiable customer media only with permission.
