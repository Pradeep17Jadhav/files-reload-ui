import { Button } from "uireload/components/button";
import { Text } from "uireload/components/text";
import { T } from "../text/en";
import { RouterLink } from "./router";

export function NotFound() {
  return (
    <div className="page narrow">
      <Text variant="h1" size="2xl">{T.notFound.title}</Text>
      <p>{T.notFound.text}</p>
      <Button as={RouterLink} href="/" variant="solid" tone="primary">{T.notFound.action}</Button>
    </div>
  );
}
