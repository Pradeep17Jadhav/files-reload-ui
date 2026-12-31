import libheifUrl from "libheif-js/libheif-wasm/libheif-bundle.mjs?url";
import packages from "virtual:licenses";
import { Accordion } from "uireload/components/accordion";
import { Link } from "uireload/components/link";
import { T } from "../text/en";
import { ENGINES, TEXTS } from "./engineLicenses";
import { Heading, TextPage } from "./TextPage";

export function Licenses() {
  return (
    <TextPage title={T.footer.licenses}>
      <p>FilesReload is built with the open source software below. Thank you to everyone who made it.</p>
      <Heading>Engines</Heading>
      <p>These programs do the heavy work, compiled for the browser.</p>
      <Accordion size="sm" lazy headingLevel={3} items={ENGINES.map(({ name, inside, license, copyright, url }) => ({
        id: name,
        title: name,
        description: `${license}, in ${inside}`,
        children: <><p>{copyright}</p><pre>{TEXTS[license]}</pre><Link href={url} external>Source code</Link></>,
      }))} />
      <Heading>libheif and libde265</Heading>
      <p>
        These read HEIC photos. They are libheif, copyright Struktur AG and Dirk Farin, and libde265, copyright Struktur AG, used
        under the GNU Lesser General Public License, version 3. They are a separate, unchanged file, <code>{libheifUrl}</code>,
        that you may replace with your own version. The license texts are under libheif-js below.
      </p>
      <p>
        <Link href="https://github.com/strukturag/libheif" external>Source code of libheif</Link>{" · "}
        <Link href="https://github.com/strukturag/libde265" external>Source code of libde265</Link>{" · "}
        <Link href="https://github.com/catdad-experiments/libheif-js" external>How this file is made</Link>
      </p>
      <Heading>Packages</Heading>
      <Accordion size="sm" lazy headingLevel={3} items={packages.map(({ name, version, license, url, text }) => ({
        id: name,
        title: `${name} ${version}`,
        description: license,
        children: <>{text && <pre>{text}</pre>}{url.startsWith("https://") && <Link href={url} external>Source code</Link>}</>,
      }))} />
    </TextPage>
  );
}
