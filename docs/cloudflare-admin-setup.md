# CARE CONNECTED protected content admin setup

This setup adds Cloudflare Access protected owner controls, shared interface settings, and public learning-card storage. The owner can change the English home heading and introduction, and show or hide existing built-in tools. It does not upload personal profiles, medicines, readings, documents, or reminders.

## 1. Create the D1 database

In Cloudflare, open **Workers & Pages → D1 SQL Database → Create database**. Name it `carepath-content`.

Open the database's SQL console and run both migrations in order: `migrations/0001_admin_content.sql`, then `migrations/0002_owner_settings.sql`.

## 2. Bind the database to Pages

Open **Workers & Pages → carepath → Settings → Bindings → Add → D1 database**.

- Variable name: `CARE_DB`
- D1 database: `carepath-content`
- Add the binding to Production. Add a separate preview database binding for Preview if you want admin previews to use a separate database.
- Save, then redeploy the project.

## 3. Protect the separate owner page and admin API

In **Zero Trust → Access controls → Applications**, create two self-hosted applications on the Pages hostname. Give both the same **Allow** policy with only the project owner and two trusted reviewer emails.

1. Owner website application: protect `carepath-c63.pages.dev/admin*`. This keeps the separate admin page behind sign-in.
2. Admin API application: protect `carepath-c63.pages.dev/api/admin/*`. This protects the requests that read and save owner settings and shared content.

For the **admin API application**, copy its **Application Audience (AUD) Tag**. Also note your Cloudflare Zero Trust team domain, for example `https://your-team.cloudflareaccess.com`. Put this API application's AUD in `ACCESS_AUD` in step 4. Do not use the owner website application's AUD there.


## 4. Add the Pages settings

Open **Workers & Pages → carepath → Settings → Variables and Secrets** and add these values for Production:

| Name | Value |
| --- | --- |
| `ACCESS_TEAM_DOMAIN` | Your exact Cloudflare Access team domain, starting with `https://` |
| `ACCESS_AUD` | The AUD tag for the Access application above |
| `ADMIN_OWNER_EMAIL` | The owner's exact sign-in email |
| `ADMIN_REVIEWER_EMAILS` | The two reviewer emails, separated by commas |

These are identifiers, not API keys. Keep the Access allow policy and the email list aligned. The owner is the only account allowed to change shared content; reviewer accounts can read it. Save settings and redeploy.

## 5. Confirm the setup

1. Open the separate owner website at [carepath-c63.pages.dev/admin](https://carepath-c63.pages.dev/admin) and sign in through Cloudflare Access.
2. The Owner Workspace should open with **Owner access verified**.
3. Use **Interface & tools** to edit the welcome text or choose visible built-in tools. Use **Learning content** to manage public educational cards.
4. Change the welcome text or tool visibility and choose **Save for all users**. Open the public app in a fresh tab to see the update.\n5. In **Learning content**, create a non-clinical learning card with an HTTPS source and publish it.
6. Open Ask CARE CONNECTED in a separate browser/device and check that the published card appears after the page reloads.

If the studio says storage is not configured, check the `CARE_DB` binding, migration, and redeploy. If it says sign-in is not connected, check the Access application path, policy, team domain, AUD tag, and configured email values.

## Security boundaries

- Personal health information and uploaded documents stay in each user's browser. The D1 database contains only reviewed learning cards and content change snapshots.
- The Access JWT signature, issuer, audience, expiration, and email are checked by the server. Requests without a valid configured Access identity are rejected.
- All shared edits currently require the configured owner. Reviewers have read access. Cloudflare Access is responsible for sign-in; this app does not store passwords.
- Admin API and D1 data are not active until the dashboard setup above is completed. A GitHub push alone cannot create the Cloudflare database or Access policies.
- This implements protected owner interface settings, built-in tool visibility, shared content editing, and audit snapshots. It does not let the owner invent new tool code from the dashboard; new features still require code and a deployment. It does not implement user accounts for patients, encrypted cloud health-record sync, caregiver sharing, remote device logout, or a three-device session cap.
- Browser reminder notifications still depend on the app/browser running and are not a guaranteed alarm service.
