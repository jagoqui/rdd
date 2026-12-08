const escapeHtml = (text: string): string =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

const document = (title: string, body: string): string =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(title)}</title><style>body{font-family:system-ui,sans-serif;max-width:32rem;margin:3rem auto;padding:0 1rem}input{width:100%;box-sizing:border-box;padding:.5rem;margin:.5rem 0}button{padding:.5rem 1rem}</style></head><body>${body}</body></html>`;

// The form posts to the same single-use path; the page holds no state and never prints a key back.
export const renderFormPage = (action: string): string =>
  document(
    'Connect the reviewer',
    `<h1>Connect the reviewer</h1><p>Paste the API key of your reviewer provider. It is stored in this computer's keychain and never goes through the chat.</p><form method="post" action="${escapeHtml(action)}"><label for="key">API key</label><input id="key" name="key" type="password" autocomplete="off" required><button type="submit">Save</button></form>`,
  );

export const renderMessagePage = (title: string, message: string): string =>
  document(title, `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>`);
