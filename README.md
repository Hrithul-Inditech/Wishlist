# Secret Santa wishlist board

A festive board where colleagues pin their Secret Santa wishlists as gift tags. It's a static site for GitHub Pages, and uses Firebase for sign-in and storage. Only people with an **@inditechme.com** email can sign in, read the board or add wishes.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The whole site |
| `firebase-config.js` | Your Firebase project settings and the allowed domain |
| `firestore.rules` | Database rules: only @inditechme.com colleagues can read, and each person can write only their own tag |

## One-time setup (about 10 minutes)

### 1. Create the Firebase project
1. Go to https://console.firebase.google.com and click **Add project** (Google Analytics is not needed). The free Spark plan is enough.
2. In the project, click the **Web** icon (`</>`) to register a web app. Copy the `firebaseConfig` values into `firebase-config.js`.

### 2. Turn on sign-in
**Build → Authentication → Get started → Sign-in method**:
- **Email/Password**: enable it and turn on **Email link (passwordless sign-in)**. This works for every @inditechme.com mailbox, whether it's Google, Microsoft 365 or anything else.
- **Google** (optional): enable it if inditechme.com uses Google Workspace, so colleagues can sign in with one click.

Then go to **Authentication → Settings → Authorized domains → Add domain** and add `<your-github-username>.github.io` (or your custom domain).

### 3. Create the database and lock it to the domain
1. **Build → Firestore Database → Create database**. Pick a nearby location and start in **production mode**.
2. Open the **Rules** tab, paste in the contents of `firestore.rules`, then click **Publish**.

The rules are what actually enforce the domain: someone outside @inditechme.com can open the page but can't read or write any wishes.

### 4. Publish on GitHub Pages
1. Create a repository on GitHub, for example `secret-santa`.
2. Push this folder to it:
   ```
   git remote add origin https://github.com/<your-username>/secret-santa.git
   git push -u origin main
   ```
3. On the repository page, go to **Settings → Pages → Build and deployment**. Set **Source** to "Deploy from a branch", **Branch** to `main`, and the folder to `/ (root)`, then click **Save**.
4. After a minute the site is live at `https://<your-username>.github.io/secret-santa/`.

GitHub Pages on a free account needs a **public** repository. That's fine here: the code is public, but the wishes stay in Firebase behind the domain rules.

## How colleagues use it
1. Open the link and enter their work email (or use **Continue with Google**).
2. Click the sign-in link in the email, on the same device.
3. Add wishes (with an optional link, budget, size or colour, and a top pick) and add "Good to know" hints.

## Moderation
To remove or change anyone's tag, use the Firebase console: **Firestore Database → wishes**. Each document is one person's tag.
