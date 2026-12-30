# Security section: questions for the technical team

The landing page's security section (`src/components/v2/Trust.tsx`, item 04 of *Website Improvements*) publishes only what the team has verified. These answers unlock the rest. Each answer replaces a dashed "to confirm" line, worded as given.

## Already published (please confirm it's still right)

- Google sign-in (OAuth) connects the account. *(Product Documentation §4)*
- Every dashboard request must carry the sign-in token (`Authorization: Bearer`). *(API contract)*
- Pages that show account data open only for signed-in users. *(PRD NAV-06; built)*
- Data is retrieved, cleaned and stored in the platform's structured database. *(PRD §1.4, §2.1)*
- The AI agents read data only through predefined analyses and never write their own queries. *(PRD §2.4)*
- It analyses and recommends, and never changes the Google Ads account. *(FAQ Q06)*
- We never ask for the user's Google password. *(follows from Google sign-in; the email route has no password field either)*

## Needed

1. **Permissions.** Which Google OAuth scopes are requested? (For the Google Ads API this is usually `https://www.googleapis.com/auth/adwords`, which can read *and* write, so the site will say the product *doesn't* make changes, not that it *can't*.) Anything else, such as email or profile?
2. **Storage.** Which hosting provider and region? Is the data encrypted in transit (HTTPS) and at rest?
3. **Tokens.** Where are the Google refresh tokens kept, and are they encrypted? *(The site's own sign-in token is in the browser's localStorage.)*
4. **Access.** Can anyone at DigitalMantra see a customer's account data? Who, and when (for example, support only with permission)?
5. **Isolation.** Does the backend check that a token can only read its own account's data?
6. **Retention.** How long are synced data, AI conversations and sign-in tokens kept? What happens after someone stops using the product?
7. **Disconnect.** Is there (or will there be) a Disconnect button? Revoking access from Google account settings (myaccount.google.com → Security → Third-party connections) always works. Should the site say that?
8. **Deletion.** How does someone request deletion (email, button), and how long does it take?
9. **Email sign-in.** `/auth/signup?email=` connects Google Ads with only an email. How is that email proved to be the account owner's?
10. **Account choice.** The PRD has users choose the Customer ID and history period; the live sign-in doesn't yet. Which is right? *(The site describes neither for now.)*

## Answers (technical team, 23 Dec 2026)

- **Already published:** all seven confirmed. Tokens are JWT; that's a backend detail and changes no copy.
- **1. Permissions:** keep "doesn't make changes", never "can't". The API has only read (GET) endpoints. *(Published wording unchanged.)*
- **2. Storage:** not deployed yet. GCP is the plan, so the hosting line stays off the site until it is. Encryption at rest is answered for tokens only (3).
- **3. Tokens:** stored encrypted in Postgres, linked to a user ID and email. *(Published: "stored encrypted, linked to your user account".)*
- **4. Access:** not defined yet; to be decided. *(Still a "to confirm" line.)*
- **5. Isolation:** every API call checks that the requesting user's token matches the client ID of the data being fetched. *(Published.)*
- **6. Retention:** not decided (around 90 days is being considered; the refresh token is deleted). *(Not published.)*
- **7. Disconnect:** not built. Designed into the dashboard's profile menu alongside Sync data and Delete account. *(Not published until built.)*
- **8. Deletion:** not built. *(Not published.)*
- **10. Account choice:** the connect step now asks for the platform (Google Ads, Meta Ads, ChatGPT Ads) and the Customer ID, then Connect.