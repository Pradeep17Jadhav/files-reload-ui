import { Button } from "uireload/components/button";
import { T } from "../text/en";
import { RouterLink } from "./RouterLink";
import { MessagePage } from "./TextPage";

export const NotFound = () => (
  <MessagePage title={T.notFound.title} text={T.notFound.text} action={<Button as={RouterLink} href="/" variant="solid" tone="primary">{T.notFound.action}</Button>} />
);
