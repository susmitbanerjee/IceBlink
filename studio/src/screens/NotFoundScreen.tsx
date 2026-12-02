import { Link } from "wouter";
import { useDocumentTitle } from "../app/useDocumentTitle";
import { PageHeader } from "../components/PageHeader";
import styles from "./NotFoundScreen.module.css";

/** A path under /studio that matches no destination: say so and offer the way back. */
export function NotFoundScreen() {
  useDocumentTitle("Page not found");
  return (
    <>
      <PageHeader
        title="Page not found"
        lead="Studio has no page at this address. It may have moved, or the link may be mistyped."
      />
      <p className={styles.body}>
        <Link href="/">Go to the overview</Link>
      </p>
    </>
  );
}
