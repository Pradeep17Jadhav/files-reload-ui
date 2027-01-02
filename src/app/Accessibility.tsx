import { T } from "../text/en";
import { Contents } from "./Contents";
import { MailLink } from "./MailLink";
import { Heading, TextPage } from "./TextPage";

const PARTS = {
  keyboard: "With a keyboard", reader: "With a screen reader", see: "Size, colors and motion",
  tested: "What we test", missing: "What does not work well yet", tell: "Tell us what stops you",
};
const Part = ({ id }: { id: keyof typeof PARTS }) => <Heading id={id}>{PARTS[id]}</Heading>;

const KEYS: readonly { where: string; keys: readonly [keys: string, does: string][] }[] = [
  { where: "Everywhere", keys: [["Tab", "goes to the next button or field"], ["Escape", "closes a menu or a window"], ["Ctrl or Command and Enter", "presses the main button of a tool that works on files"]] },
  { where: "Pages, pictures and files in an order", keys: [["Shift and the arrow keys", "move one to another place. There are also buttons for it."]] },
  { where: "Cropping, and boxes on a page or picture", keys: [["Arrow keys", "move the area or the box"], ["Shift and the arrow keys", "change its size"], ["Delete", "removes a box"]] },
  { where: "Pictures that can be zoomed", keys: [["+ and -", "zoom in and out"]] },
  { where: "Sound", keys: [["Space", "plays and pauses"], ["Left and right", "move by a second, and with Shift by five"], ["Page up and Page down", "move by ten seconds"], ["Home and End", "go to the start and the end, on the wave"], ["L", "repeats"], ["I and O", "set the start and the end of a selection"]] },
  { where: "The part of a video to keep", keys: [["Left and right", "move the start or the end, whichever you are at"]] },
  { where: "Painting, and picking colors", keys: [["Arrow keys", "move the brush or the marker"], ["Space", "paints or picks"]] },
];

export function Accessibility() {
  return (
    <TextPage title={T.footer.accessibility} changed>
      <p>Everyone should be able to use these tools. This page says what works, which keys there are, and what does not work well yet.</p>
      <Contents parts={Object.entries(PARTS).map(([id, title]) => ({ id, title }))} />

      <Part id="keyboard" />
      <p>Tools are made to work without a mouse, and the place you are at has a clear outline. The first press of Tab on a page offers a link that skips the menu.</p>
      <dl className="keys">
        {KEYS.map(({ where, keys }) => (
          <div key={where}>
            <dt>{where}</dt>
            {keys.map(([key, does]) => <dd key={key}><strong>{key}</strong> {does}</dd>)}
          </div>
        ))}
      </dl>

      <Part id="reader" />
      <ul>
        <li>Buttons, fields and sliders have names that can be read aloud.</li>
        <li>Pages have headings, so that you can jump from part to part.</li>
        <li>When something is moved to another place, its new place is announced.</li>
        <li>Errors say in words what went wrong, and not only with a color.</li>
      </ul>

      <Part id="see" />
      <ul>
        <li>Pages fit a window that is only 320 pixels wide, without scrolling sideways. So you can also zoom in a lot in your browser.</li>
        <li>You can choose a light or a dark look, or follow your device, with the menu at the top.</li>
        <li>Some movement stops when your device asks for less of it. For example, the preview of Images to GIF then waits until you play it.</li>
      </ul>

      <Part id="tested" />
      <p>Automatic tests open nearly every tool with a file in it. They check that each button and field has a name, that each picture has a description or is marked as decoration, and that nothing is wider than a narrow phone. One test does a whole job, rearranging a PDF, with only the keyboard.</p>
      <p>We have not tried every tool with a screen reader, and no independent expert has checked the site. So we do not claim that it meets a certain standard.</p>

      <Part id="missing" />
      <ul>
        <li><strong>Sign PDF:</strong> drawing a signature needs a mouse, a pen or a finger. You can type it or use a picture instead.</li>
        <li><strong>Erase objects from photo:</strong> painting with the keys works, but is slow.</li>
        <li><strong>Tools for pictures and pages:</strong> a preview is not described in words, so it is hard to judge a result without seeing it.</li>
        <li><strong>Diff checker:</strong> its table of changes has not been tried with a screen reader.</li>
        <li><strong>PDF files that you make or change here</strong> may lack the marks that help screen readers.</li>
        <li><strong>Movement:</strong> not every small animation stops when your device asks for it.</li>
      </ul>

      <Part id="tell" />
      <p>Write to <MailLink />. It helps to know which tool it was, what you wanted to do, and your browser and screen reader or other aid.</p>
    </TextPage>
  );
}
