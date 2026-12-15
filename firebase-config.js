// Paste the web app config from Firebase console → Project settings → Your apps → SDK setup (Config).
// These values are public identifiers, not secrets: access is enforced by firestore.rules.
export default {
  apiKey: "PASTE_API_KEY",
  authDomain: "PASTE_PROJECT_ID.firebaseapp.com",
  projectId: "PASTE_PROJECT_ID",
  appId: "PASTE_APP_ID",

  // Only email addresses on this domain can sign in and see the board.
  allowedDomain: "inditechme.com"
};
