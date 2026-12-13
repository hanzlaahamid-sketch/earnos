# Switching on more ways to sign in

Each button on the sign-in page wakes up once its two keys are added in Vercel (Project, Settings,
Environment Variables), followed by a new deployment. Add them yourself; never paste them into a chat.

| Provider | Where to make the keys | Return address to give them | Names in Vercel |
| --- | --- | --- | --- |
| Microsoft | portal.azure.com, App registrations (choose personal and work accounts) | https://earnos-sand.vercel.app/api/auth/microsoft/callback | MICROSOFT_CLIENT_ID, MICROSOFT_CLIENT_SECRET |
| GitHub | github.com/settings/developers, New OAuth App | https://earnos-sand.vercel.app/api/auth/github/callback | GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET |
| Facebook | developers.facebook.com, Create app, Facebook Login | https://earnos-sand.vercel.app/api/auth/facebook/callback | FACEBOOK_CLIENT_ID, FACEBOOK_CLIENT_SECRET |

Google and username sign-in already work. Apple needs a paid Apple developer account and is not built.
