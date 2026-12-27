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

## 3. Protect the admin API with Cloudflare Access

In **Zero Trust → Access controls → Applications**, create an application for the Pages hostname and the path:

`carepath-c63.pages.dev/api/admin/*`

Use an **Allow** policy containing only the project owner and the two trusted reviewer email addresses. Do not protect the whole public site unless you want every visitor to sign in. The API also checks the signed Cloudflare Access JWT itself and checks the email against the settings in step 4.

In the Access application settings, copy the **Application Audience (AUD) Tag**. Note your Cloudflare Zero Trust team domain, for example `https://your-team.cloudflareaccess.com`.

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

1. Visit the public CARE CONNECTED site and open **Admin Preview / Content Studio**.
2. Cloudflare Access should ask you to sign in for the admin API request.
3. Sign in with the configured owner email. The Content Studio should show **Owner connected**.
4. Open **Interface & tools**, change the English welcome text or hide a built-in tool, then save and reload the app to see the change.\n5. Open **Learning content**, create a non-clinical learning card with an HTTPS source, and publish it.
6. Open Ask CARE CONNECTED in a separate browser/device and check that the published card appears after the page reloads.

If the studio says storage is not configured, check the `CARE_DB` binding, migration, and redeploy. If it says sign-in is not connected, check the Access application path, policy, team domain, AUD tag, and configured email values.

## Security boundaries

- Personal health information and uploaded documents stay in each user's browser. The D1 database contains only reviewed learning cards and content change snapshots.
- The Access JWT signature, issuer, audience, expiration, and email are checked by the server. Requests without a valid configured Access identity are rejected.
- All shared edits currently require the configured owner. Reviewers have read access. Cloudflare Access is responsible for sign-in; this app does not store passwords.
- Admin API and D1 data are not active until the dashboard setup above is completed. A GitHub push alone cannot create the Cloudflare database or Access policies.
- This implements protected owner interface settings, built-in tool visibility, shared content editing, and audit snapshots. It does not let the owner invent new tool code from the dashboard; new features still require code and a deployment. It does not implement user accounts for patients, encrypted cloud health-record sync, caregiver sharing, remote device logout, or a three-device session cap.
- Browser reminder notifications still depend on the app/browser running and are not a guaranteed alarm service.
