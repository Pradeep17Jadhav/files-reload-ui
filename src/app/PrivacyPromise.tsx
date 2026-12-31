import { FeatureList } from "uireload/components/feature-list";
import { Link } from "uireload/components/link";
import { SectionHeader } from "uireload/components/section-header";
import { Stack } from "uireload/components/stack";
import { Tile } from "uireload/components/tile";
import CloudOffOutlined from "uireload/icons/CloudOffOutlined";
import DatabaseOutlined from "uireload/icons/DatabaseOutlined";
import LaptopOutlined from "uireload/icons/LaptopOutlined";
import LockFilled from "uireload/icons/LockFilled";
import VisibilityOffOutlined from "uireload/icons/VisibilityOffOutlined";
import { T } from "../text/en";
import { RouterLink } from "./router";

const t = T.promise;
const ICONS = { upload: <CloudOffOutlined />, store: <DatabaseOutlined />, local: <LaptopOutlined />, watch: <VisibilityOffOutlined /> };

/** What this site promises about files, for everyone to see. Every line has to be true, and the tests watch the network for it. */
export function PrivacyPromise({ columns, check = false }: { columns: 2 | 4; check?: boolean }) {
  return (
    <Tile as="section" className="promise" aria-labelledby="promise" padding="lg">
      <Stack spacing={2.5}>
        <SectionHeader
          size="sm"
          layout="split"
          titleId="promise"
          title={<span className="promise-title"><LockFilled />{t.title}</span>}
          description={t.text}
          {...(check ? { actions: <Link as={RouterLink} href="/privacy/">{t.check}</Link> } : {})}
        />
        <FeatureList columns={columns} items={(["local", "upload", "store", "watch"] as const).map((id) => ({ id, icon: ICONS[id], ...t.points[id] }))} />
      </Stack>
    </Tile>
  );
}
