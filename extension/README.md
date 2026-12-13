# Save to Citenest (Chrome extension)

Saves the page you're reading as a source in Citenest. It reads the page's citation info
(title, authors, year, site, DOI) and any text you selected, then opens citenest.org so you
can pick which paper it goes in.

## Try it yourself
1. Go to `chrome://extensions` and turn on **Developer mode** (top right).
2. Click **Load unpacked** and pick this `extension` folder.
3. Pin it, open any article, and click the Citenest icon.

## Put it on the Chrome Web Store
1. Zip the contents of this folder (manifest.json at the top of the zip).
2. Sign up at https://chrome.google.com/webstore/devconsole (Google charges a one-time developer fee).
3. Upload the zip, add screenshots and a description, and submit it for review.

It only asks for `activeTab` and `scripting`, so it can read the page only when you click it.
