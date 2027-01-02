import { Link } from "uireload/components/link";
import { PageFooter } from "uireload/components/page-footer";
import { Stack } from "uireload/components/stack";
import ShieldOutlined from "uireload/icons/ShieldOutlined";
import { BUILT_WITH, PROJECTS } from "../lib/projects";
import { T } from "../text/en";
import { GROUPS, groupPath, toolPath, TOOLS, toolsOf, type ToolGroup } from "../tools/registry";
import { INFO_PAGES } from "./infoPages";
import { Logo } from "./Logo";
import { RouterLink } from "./RouterLink";

/** What most people look for. The others are one press further. */
export const COMMON = {
  pdf: ["merge-pdf", "split-pdf", "compress-pdf", "sign-pdf", "images-to-pdf", "pdf-to-images"],
  image: ["compress-image", "resize-image", "crop-image", "convert-image", "remove-background", "collage-maker"],
  audio: ["trim-audio", "join-audio", "convert-audio", "compress-audio", "voice-recorder"],
  video: ["screen-recorder", "trim-video", "mute-video", "extract-audio"],
  code: ["diff-checker", "json-formatter", "password-generator", "qr-code-generator", "qr-code-scanner"],
} as const satisfies Record<ToolGroup, readonly string[]>;

const COLUMNS = [
  ...GROUPS.map((group) => ({
    title: T.groups[group],
    links: [
      ...COMMON[group].flatMap((id) => TOOLS.filter((tool) => tool.id === id)).map((tool) => ({ label: tool.name, href: toolPath(tool) })),
      { label: <strong>{T.group[group].door(toolsOf(group).length)}</strong>, href: groupPath(group) },
    ],
  })),
  ...[false, true].map((legal) => ({
    title: legal ? T.footer.legal : T.footer.more,
    links: INFO_PAGES.filter((page) => !!page.legal === legal).map(({ name, path }) => ({ label: name, href: path })),
  })),
  { title: T.footer.projects, links: PROJECTS.filter(({ show }) => show).map(({ name, url }) => ({ label: name, href: url, external: true })) },
];

/** Large, with the way to everything, on pages to read and to choose from. */
export const FullFooter = () => (
  <PageFooter
    className="full-footer"
    data-uir-scheme="dark"
    linkComponent={RouterLink}
    brand={<RouterLink href="/" className="brand" aria-label={T.nav.home}><Logo />{T.brand}</RouterLink>}
    description={T.footer.lead}
    groups={COLUMNS}
    classNames={{ about: "footer-about", "group-title": "footer-title", "bottom-start": "footer-rights" }}
    bottomStart={<>{T.footer.rights} {T.footer.builtWith} <Link href={BUILT_WITH.url} external>{BUILT_WITH.name}</Link></>}
    bottomEnd={<span className="footer-promise"><ShieldOutlined />{T.promise.title}</span>}
  />
);

/** One line, so that a tool has the window for itself. */
export const ToolFooter = ({ onGuide }: { onGuide: (() => void) | null }) => (
  <PageFooter
    className="app-footer"
    bottomStart={T.footer.rights}
    bottomEnd={
      <Stack as="nav" direction="row" wrap spacing={2} aria-label={T.footer.more}>
        {onGuide && <Link as="button" type="button" underline="hover" onClick={onGuide}>{T.guide.open}</Link>}
        {INFO_PAGES.filter(({ always }) => always).map(({ name, path }) => <Link key={path} as={RouterLink} href={path} underline="hover">{name}</Link>)}
      </Stack>
    }
  />
);
