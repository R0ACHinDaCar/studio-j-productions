# Studio J Productions

The public portfolio, project inquiry form, client portal, and studio desk run on Next.js. The app uses Studio J’s existing Supabase Auth accounts and the clients, projects, messages, and leads tables. The public images and film excerpts are adapted from the studio’s own work.

## Run the site

Use Node 22 or newer. Run `npm ci`, set the variables listed in `.env.example`, then run `npm run dev`. Run `npm run check` and `npm run build` to verify a release. Vercel runs the build on deployment.

## Winter reel offer

The homepage links to `/holiday-reel` while the promotion is open in the America/New_York time zone. The $125 package includes up to 45 minutes on site at one local business, one edited 15–30 second vertical reel and one revision. The form collects requests for Jake to confirm. It saves the offer and its source with the inquiry and includes the same scope in the studio notification. The campaign dates, markets and coverage live in `lib/holiday-reel.ts`.

## Invite a client

For a single job, choose **New one-off project** at `/admin`, enter the client name and project title, and set a project password. Add a photo gallery, a video delivery link, or a shared folder when the files are ready. Copy the project link and share its password separately. The client can open that one project without an account or email address.

To share an existing project, select it and choose **Share project**. Enable **Share invoice and amount due** to include billing on that link. You can also replace the link and password or turn access off. New visits require the project password. A successful unlock lasts up to eight hours on that browser. Changing or revoking the link invalidates existing sessions. External links keep their own access settings.

## Give a client a full workspace

1. Sign in at `/admin` and select **Invite client**. You can also open an inquiry and select **Invite this client**.
2. Enter the name and email the client will use for future sign-ins. Select **Create invite link**.
3. Select **Copy link** or **Open text message** and share the personal link directly with that client.
4. The client opens the link, chooses a password, and enters their workspace. Use **Add project** to add project details, files, or an invoice before you send the link.

A preview of the URL cannot consume it. Supabase checks the token when the client submits a password. Generate a new setup link for an expired invitation. For an existing client who forgot their password, select **Reset access** on their record.

## Project invoices

In **Projects**, open **Edit project** to upload an invoice PDF (up to 3 MiB) and enter the amount due in USD. Clients can view or download the PDF in their personal studio. A saved amount of zero displays as $0.00. Existing invoice links also work, and an uploaded PDF takes priority.

When a payment arrives, select the project and choose **Mark as paid**. This sets its balance to $0.00 and shows **Paid** beside the invoice. The desk records the payment date in Eastern time. Use **Edit project → Paid on** to correct a date or supply the date of an older payment. Entering a new positive amount reopens billing for that project. Password-protected links show payment status when invoice sharing is enabled.

## Deadlines and client updates

At 9 a.m. Eastern, the studio inbox receives a reminder for each active project due in three calendar days. The email opens the project in Studio Desk. A deadline added or moved inside that window is picked up by the next daytime check. Each project gets one reminder per due date. Delivering or archiving a project stops future reminders for it.

Set **Projected completion** in the project editor. Open projects with dates appear first in deadline order. Delivered, paid projects move automatically to the desk archive. Clients retain their project, files and invoices, including access through existing project links. Open **Edit project** to upload a cover photo. It appears in the client studio and on the unlocked project page. The calendar marks each date with a deadline. **Total outstanding** includes balances on delivered projects.

Adding a project to an account, changing its status, or choosing **Request files** prepares a client email. The follow-up dialog shows the email status, the client's phone number, and a message to copy into your texting app. Phone numbers can be updated under **Clients** and **Inquiries**. Choose the intended UGREEN collection when requesting files.

## Review proofs and final files

Upload a browser-playable H.264 MP4 in **Review proof**. The shorter video dimension can be up to 720 pixels and the file can be up to 50 MB. The client can watch the proof and leave a timestamped note in their studio or on their unlocked project link. Replacing the proof preserves earlier feedback for the studio. Paste the NAS link for the 4K download into **Video delivery link**. Add a gallery or folder under **Photo delivery link** when the project also includes photography. Clients can open each delivery from their personal studio or an unlocked project link.

## Hosting

The public domain is `www.studiojproductions.net`. The `studio-invite` and `project-access` Supabase Edge Functions deploy separately from Vercel. Their source is under `supabase/functions`. Studio operations require the owner’s confirmed Supabase identity. The service-role key stays in the functions’ environment. The web app uses the public Supabase key and existing row-level policies. The database migrations under `supabase/migrations` configure password sharing, project balances, and private invoice storage. Both functions verify their own access requirements, as configured in `supabase/config.toml`.

The booking endpoint saves the inquiry to the studio desk before sending the studio notification using Resend. The client invitation flow works without an email delivery service.
