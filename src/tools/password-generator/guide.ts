import type { Guide } from "../guide";

export default {
  title: "Password generator strong and random, free",
  description: "Generate strong random passwords from 8 to 64 characters, or PINs. Made on your device, never sent or saved. Free password generator, no sign-up.",
  how: "How to make a strong password",
  steps: [
    "Choose “Password” or “PIN”, and the length.",
    "Choose the kinds of letters, if a website asks for certain ones.",
    "Copy it, and keep it in a password manager.",
  ],
  facts: [
    ["Length", "8 to 64 letters, or 4 to 12 digits for a PIN"],
    ["Random", "From the secure generator of your browser"],
    ["Saved", "Never. Only your choices are remembered, in this browser"],
  ],
  questions: [
    ["How long should a password be?", "16 letters or more for anything that matters. The bar shows how hard it would be to guess. Each letter more makes it many times harder to guess. Length counts for more than strange signs."],
    ["Can you see my password?", "No. It is made on your device, and is neither sent nor saved. It is gone when you close the page. You can check this yourself: the page sends nothing when you press the button. Copy the password into your password manager right away."],
    ["Why leave out letters that look alike?", "I, l and 1 are easy to mix up when you type a password from a screen or from paper. Without them it is only a little weaker. Turn this on for a Wi-Fi password or for one that you read out on the phone. If you only ever copy it, you do not need it."],
    ["Is a PIN as safe as a password?", "No. Use one only where wrong tries are limited, as on a phone or a bank card. A PIN with 4 digits has only 10,000 possibilities, which a computer tries in no time. Take 6 digits or more where you can."],
    ["Should I use the same password twice?", "No. If one website loses it, others can be opened with it. Make a new one for each account and keep them in a password manager. Programs such as Bitwarden and KeePass, or the one in your browser, remember them for you. Your email account needs the strongest one, since other passwords are reset through it."],
    ["Do signs such as ! and # make it safer?", "A little. More letters help more. Turn the signs off if a website does not accept them, and add a few letters instead. 16 random letters and digits are already very strong. Some websites ask for at least one sign, so turn them on there."],
    ["Can I make several passwords at once?", "Yes. Choose how many you need, and copy them one by one or all together. This is useful for the accounts of a team or a class. Each one is made on its own, so knowing one says nothing about the others."],
  ],
  related: ["hash-generator", "protect-pdf", "qr-code-generator"],
} satisfies Guide;
