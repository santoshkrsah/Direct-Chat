# Direct Chat

**Live (test site):** <https://tools.infy.click/Direct-Chat/> · [How to use it](https://tools.infy.click/help.html#Direct-Chat)

Send a WhatsApp message to any number without saving it in your contacts. Runs in
the browser. Part of [Jugaad Box](https://github.com/santoshkrsah/Jugaad-Box).

## Screenshots

With a made-up number.

**Light mode**

![Direct Chat in light mode](screenshots/light.png)

**Dark mode**

![Direct Chat in dark mode](screenshots/dark.png)

## Notes

- `index.html` holds the page and styles, `direct.js` the number handling.
- The button opens `https://wa.me/<number>?text=<message>`, WhatsApp's own public link.
  The message is only typed in; the person presses send in WhatsApp.
- Pasted numbers are cleaned: spaces, dashes, 0, 00 or +91 in front, Hindi digits, a
  number inside a sentence, or a wa.me link. A number with + picks its country.
- The number and message are not saved and do not reach the server. Only the chosen
  country is kept in the browser (`localStorage` key `chat-country`).
- The dark/light button and footer come from `../theme.js` in the Jugaad Box repo.

Not made by or connected with WhatsApp.
