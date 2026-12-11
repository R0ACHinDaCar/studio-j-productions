# Studio J Productions

The public portfolio, project inquiry form, client portal, and studio desk run on Next.js. The app uses Studio J’s existing Supabase Auth accounts and the clients, projects, messages, and leads tables. The public images and film excerpts are adapted from the studio’s own work.

## Run the site

Use Node 22 or newer. Run `npm ci`, set the variables listed in `.env.example`, then run `npm run dev`. Run `npm run check` and `npm run build` to verify a release. Vercel runs the build on deployment.

## Invite a client

For a single job, choose **New one-off project** at `/admin`, enter the client name and project title, and set a project password. The file link is optional. Copy the project link and share its password separately. The client can open that one project without an account or email address.

To share an existing project, select it and choose **Share project**. Enable **Share invoice and amount due** to include billing on that link. You can also replace the link and password or turn access off. New visits require the project password. A successful unlock lasts up to eight hours on that browser. Changing or revoking the link invalidates existing sessions. External links keep their own access settings.

## Give a client a full workspace

1. Sign in at `/admin` and select **Invite client**. You can also open an inquiry and select **Invite this client**.
2. Enter the name and email the client will use for future sign-ins. Select **Create invite link**.
3. Select **Copy link** or **Open text message** and share the personal link directly with that client.
4. The client opens the link, chooses a password, and enters their workspace. Use **Add project** to add project details, files, or an invoice before you send the link.

A preview of the URL cannot consume it. Supabase checks the token when the client submits a password. Generate a new setup link for an expired invitation. For an existing client who forgot their password, select **Reset access** on their record.

## Project invoices

In **Projects**, open **Edit project** to upload an invoice PDF (up to 3 MiB) and enter the amount due in USD. Clients can open the PDF in their personal studio. A saved amount of zero displays as $0.00. Existing invoice links also work, and an uploaded PDF takes priority.

When a payment arrives, select the project and choose **Mark as paid**. This sets its balance to $0.00 and shows **Paid** beside the invoice. Entering a new amount due reopens billing for that project. Password-protected links show payment status when invoice sharing is enabled.

## Hosting

The public domain is `www.studiojproductions.net`. The `studio-invite` and `project-access` Supabase Edge Functions deploy separately from Vercel. Their source is under `supabase/functions`. Studio operations require the owner’s confirmed Supabase identity. The service-role key stays in the functions’ environment. The web app uses the public Supabase key and existing row-level policies. The database migrations under `supabase/migrations` configure password sharing, project balances, and private invoice storage. Both functions verify their own access requirements, as configured in `supabase/config.toml`.

The booking endpoint saves the inquiry to the studio desk before sending the studio notification using Resend. The client invitation flow works without an email delivery service.
