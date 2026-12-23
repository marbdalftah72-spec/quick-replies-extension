# Testing and Release Checklist

Manual QA for the Quick Replies Chrome extension (Manifest V3): ready-made
replies with categories, search, variables, and Arabic support.

## Load the extension locally

1. Open `chrome://extensions` and enable Developer mode.
2. Choose **Load unpacked** and select this repository folder.
3. Confirm the extension loads with no manifest errors and its popup opens.

## Functional checks

- [ ] Create, edit, and delete a reply; it survives closing and reopening the popup.
- [ ] Assign a reply to a category and filter the list by that category.
- [ ] Search finds replies by a word in the title and by a word in the body.
- [ ] A reply containing a variable prompts for / substitutes the value before insertion.
- [ ] Inserting a reply places the text in the focused field on a normal web page.
- [ ] Arabic reply text renders right-to-left and inserts without character corruption.
- [ ] Options page changes persist after a browser restart.

## Release checks

- [ ] `manifest.json` version bumped for the release.
- [ ] No credentials, tokens, or personal data in any committed file.
- [ ] README quickstart followed from a clean checkout.
- [ ] Packaged zip rebuilt from the same files that were tested.

## Reporting a problem

Include the browser version, the page type where insertion was tried,
the exact reply text (with variables), and the expected versus actual result.
