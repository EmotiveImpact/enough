---
inclusion: fileMatch
fileMatchPattern: "mobile/src/(app|components)/**/*.tsx"
---

# Design rules

## Sentence first

- Each screen leads with one sentence that says what is going on: "Kemi's Sunday trims need **one more** by **Fri 6 pm**."
- Tappable words (`Tok`) change a term in place. Bold words (`B`) carry the facts.
- Inline chips (a face, a photo, an icon tile, a calendar) sit **on the text line, centred with the words**. They never drop below the line. Use the `Say` component in `Sentence.tsx`, which centres them on each line.

## Images and icons

- Real photos for people and jobs (`mobile/assets/people`, `mobile/assets/photos`). No drawn or illustrated avatars.
- Every icon is centred inside its box, both ways. A blank icon is a bug: check class and name clashes.

## Layout

- Top bar on main screens: **"Enough."** on the left, a **bell** on the right. Inner screens: a blue chevron with the screen you came from, and a small title that appears on scroll.
- Bottom bar **C3**: Home, Search, a black **+**, Crews, and **You** (your photo with a red message count). No dot under the active tab.
- The **You** page is a full Apple-style page, in place of a side menu. Messages is its first row.
- The bar shows on main screens and the You page, and hides on deeper pages. The last card must scroll clear of the bar (`TAB_SPACE`).
- The **+** sheet (I want / I need / I've got) sits above the bar.

## Theme

- Light and dark, following the device (`userInterfaceStyle: automatic`). Colours come from `src/theme.tsx`. Brand blue `#3346D5`, badge red `#E5484D`.

## Words

- Short, plain sentences. "Held by our payment partner", not "escrow".
- Say why someone does not fit and the smallest fix: "Try 12.30 pm", "Raise to £18".

## Checking

- Check every screen with screenshots, in light and dark, before calling it done. CI saves them as the `screens` artifact (`scripts/shots.mjs`).
- For a design choice, mock about four options side by side first, then build the one picked.
