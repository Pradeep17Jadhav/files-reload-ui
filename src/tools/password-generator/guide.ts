import type { Guide } from "../guide";

export default {
  title: "Password generator strong and random, free",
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
    ["How long should a password be?", "16 letters or more for anything that matters. The bar shows how hard it would be to guess."],
    ["Can you see my password?", "No. It is made on your device, and is neither sent nor saved. It is gone when you close the page."],
    ["Why leave out letters that look alike?", "I, l and 1 are easy to mix up when you type a password from a screen or from paper. Without them it is only a little weaker."],
    ["Is a PIN as safe as a password?", "No. Use one only where wrong tries are limited, as on a phone or a bank card."],
    ["Should I use the same password twice?", "No. If one website loses it, others can be opened with it. Make a new one for each account and keep them in a password manager."],
    ["Do signs such as ! and # make it safer?", "A little. More letters help more. Turn the signs off if a website does not accept them, and add a few letters instead."],
    ["Can I make several passwords at once?", "Yes. Choose how many you need, and copy them one by one or all together."],
  ],
  related: ["hash-generator", "protect-pdf", "qr-code-generator"],
} satisfies Guide;
