import { useDocumentTitle } from "../app/useDocumentTitle";
import { EmptyState } from "../components/EmptyState";
import { PageHeader } from "../components/PageHeader";
import styles from "./ComingSoonScreen.module.css";

/** A destination without its screen yet: its name and a plain note. */
export function ComingSoonScreen({ title }: { readonly title: string }) {
  useDocumentTitle(title);
  return (
    <>
      <PageHeader title={title} />
      <div className={styles.body}>
        <EmptyState title="Coming soon">
          <p>This part of Studio arrives in a later release.</p>
        </EmptyState>
      </div>
    </>
  );
}
