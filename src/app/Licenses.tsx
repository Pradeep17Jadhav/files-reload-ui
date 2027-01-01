import libheifUrl from "libheif-js/libheif-wasm/libheif-bundle.mjs?url";
import lameUrl from "wasm-media-encoders/wasm/mp3?url";
import packages from "virtual:licenses";
import { Accordion } from "uireload/components/accordion";
import { Link } from "uireload/components/link";
import { T } from "../text/en";
import { ENGINES, PARTS, TEXTS } from "./engineLicenses";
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
      <p>Smaller open source parts are inside some of them:</p>
      <ul>{PARTS.map(({ name, inside, license, copyright, url }) => <li key={name}><Link href={url} external>{name}</Link>, in {inside}. {copyright}. License: {license}</li>)}</ul>
      <Heading>libheif and libde265</Heading>
      <p>
        These read HEIC photos. They are libheif 1.23.7, copyright Struktur AG and Dirk Farin, and libde265 1.0.15, copyright Struktur AG and Dirk Farin, used
        under the GNU Lesser General Public License, version 3. They are a separate, unchanged file, <code>{libheifUrl}</code>,
        that you may change, and replace with your own version. The full texts of this license, and of the GNU General Public License that it builds
        on, are under libheif-js below.
      </p>
      <p>
        <Link href="https://github.com/strukturag/libheif/tree/v1.23.7" external>Source code of libheif</Link>{" · "}
        <Link href="https://github.com/strukturag/libde265/tree/v1.0.15" external>Source code of libde265</Link>{" · "}
        <Link href="https://github.com/catdad-experiments/libheif-emscripten/tree/v1.23.7" external>How they are compiled</Link>{" · "}
        <Link href="https://github.com/catdad-experiments/libheif-js/tree/1.23.7" external>How this file is made</Link>
      </p>
      <Heading>LAME</Heading>
      <p>
        This writes MP3 files. It is LAME 3.100, copyright Mike Cheng, Mark Taylor and The LAME Project, used under the GNU Library General Public
        License, version 2 or later. It is a separate, unchanged file, <code>{lameUrl}</code>, that you may change, and replace with your own
        version. <Link href="/licenses/lgpl-2.0.txt">Read the full text of this license</Link>.
      </p>
      <p>
        <Link href="https://lame.sourceforge.io/" external>The LAME Project</Link>{" · "}
        <Link href="https://github.com/arseneyr/lame/tree/98db548e8e851defbba3184125ce10725355c332" external>Source code of this version</Link>{" · "}
        <Link href="https://github.com/arseneyr/wasm-media-encoders/tree/v0.7.0" external>How this file is made</Link>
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
