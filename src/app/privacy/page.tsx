export const metadata = { title: "Privacy", description: "What EarnOS keeps, where it goes, and how to remove it." };

export default function Page() {
  return (<>
    <h1>Privacy</h1>
    <p className="lede">What this site keeps, where it goes and how to remove it. Last updated 14 December 2026.</p>
    <h2>Browsing without an account</h2>
    <p>No account is needed. One cookie holds your time zone so results fit your country. There are no advertising or tracking cookies and no analytics scripts.</p>
    <h2>What stays in your browser</h2>
    <p>Saved tenders, the khata credit book, stock list, quotations and calculator entries are stored in your own browser. They are not sent to this site. Clearing your browser data removes them, so download a copy of anything you need.</p>
    <h2>Signing in</h2>
    <p>Signing in uses Google. Google tells this site your email address, which is kept in a sign-in cookie for up to eight hours. Only the owner&apos;s address opens the private workspace.</p>
    <p>You can instead make an account with a username and password. No email is asked for. The password is stored only in scrambled form, and your chosen work and city are kept with the account so your page looks the same on another device.</p>
    <p>If you sign in with Microsoft, GitHub or Facebook, the provider gives this site an account number and your name. No password or email address is received from them.</p>
    <h2>Investor enquiries</h2>
    <p>If you send your details on the investor page, your name, email or phone and message are stored privately, read only by the owner, and used only to reply.</p>
    <h2>The owner&apos;s workspace</h2>
    <p>Contacts, leads, messages, money records and chats the owner adds are stored in private storage (Supabase) used by this site, and hosting is by Vercel.</p>
    <h2>Messages and profile</h2>
    <p>If you sign in and send a message, your display name, profile and messages are kept in private storage used by this site. Your email address is not shown to other members or stored with your messages. You appear in the people search only if you choose to, you can block anyone, and you can ask the owner to remove your records.</p>
    <h2 id="brain">Brain</h2>
    <p>What you tell Brain to record (sales, credit, stock, notes and reminders) stays in your own browser.</p>
    <p>If you press “That didn’t work”, the sentence shown in the box is sent to this site so it can be improved. Numbers and email addresses are taken out, you can edit it first, and your name, account and address are not kept with it.</p>
    <h2 id="helper">The Windows helper</h2>
    <p>The helper is optional. It runs on your computer and accepts orders only from this site in a browser you paired with its code. It can open installed apps and your main folders, find and open documents, pictures, music and video, save notes, make a folder, change the volume, lock the screen and read battery and free space.</p>
    <p>It cannot delete files or run typed commands, and it asks on your computer before saving a note, making a folder or locking. The names of files it finds are shown to you in your browser and are not sent to this site. Close its window to stop it. Delete the downloaded file to remove it.</p>
    <h2>Outside services</h2>
    <ul>
      <li>The owner&apos;s Brain requests, and photos they ask about, are sent to Google Gemini.</li>
      <li>A question you ask in the homepage bar is sent to Google Gemini with your chosen work, city and country, not your name or email. Do not type private details into it.</li>
      <li>Picture descriptions are sent to Cloudflare or AI Horde.</li>
      <li>Business searches are sent to OpenStreetMap services.</li>
      <li>If you use a microphone button, your browser turns speech into text; Chrome sends the audio to Google to do it.</li>
      <li>Market headlines are read from Google News.</li>
    </ul>
    <h2>Removing your information</h2>
    <p>Browser records: use the remove buttons or clear the site&apos;s data. If your business appears in the owner&apos;s contact list and you want it removed, or you no longer want to be contacted, say so to the person who contacted you: the list has a do-not-contact mark that the site respects.</p>
  </>);
}
