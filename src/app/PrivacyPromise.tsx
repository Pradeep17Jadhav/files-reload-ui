import { FeatureList } from "uireload/components/feature-list";
import { Link } from "uireload/components/link";
import { SectionHeader } from "uireload/components/section-header";
import { Tile } from "uireload/components/tile";
import CloudOffOutlined from "uireload/icons/CloudOffOutlined";
import DatabaseOutlined from "uireload/icons/DatabaseOutlined";
import LaptopOutlined from "uireload/icons/LaptopOutlined";
import LockFilled from "uireload/icons/LockFilled";
import VisibilityOffOutlined from "uireload/icons/VisibilityOffOutlined";
import { T } from "../text/en";
import { RouterLink } from "./RouterLink";

const t = T.promise;
const ICONS = { upload: <CloudOffOutlined />, store: <DatabaseOutlined />, local: <LaptopOutlined />, watch: <VisibilityOffOutlined /> };

/** What this site promises about files, for everyone to see. Every line has to be true, and the tests watch the network for it. */
export function PrivacyPromise({ check = false }: { check?: boolean }) {
  return (
    <Tile as="section" className="promise" aria-labelledby="promise" padding="lg" data-uir-scheme="dark">
      <div className="promise-body">
        <div className="promise-lead">
          <span className="promise-lock" aria-hidden="true"><LockFilled /></span>
          <SectionHeader titleId="promise" title={t.title} description={t.text} />
          {check && <Link as={RouterLink} href="/privacy/">{t.check}</Link>}
        </div>
        <FeatureList columns={2} items={(["local", "upload", "store", "watch"] as const).map((id) => ({ id, icon: ICONS[id], ...t.points[id] }))} />
      </div>
    </Tile>
  );
}
