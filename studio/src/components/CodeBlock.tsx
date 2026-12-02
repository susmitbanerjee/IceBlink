import { useMemo } from "react";
import styles from "./CodeBlock.module.css";
import { tokenizeSql } from "./sqlTokens";

interface CodeBlockProps {
  /** Read-only SQL, shown as text. Long lines wrap rather than scroll. */
  readonly sql: string;
  /** Line numbers in a gutter that screen readers and copying skip. */
  readonly lineNumbers?: boolean;
}

/** Read-only SQL in mono: keywords in accent, functions violet, strings ok, numbers warn. */
export function CodeBlock({ sql, lineNumbers = true }: CodeBlockProps) {
  const lines = useMemo(() => tokenizeSql(sql), [sql]);
  return (
    <pre className={styles.code}>
      <code>
        {lines.map((tokens, index) => (
          <span key={index} className={styles.line}>
            {lineNumbers ? (
              <span className={styles.gutter} aria-hidden="true">
                {index + 1}
              </span>
            ) : null}
            <span className={styles.text}>
              {tokens.map((token, position) =>
                token.kind === "plain" ? (
                  token.text
                ) : (
                  <span key={position} className={styles[token.kind]}>
                    {token.text}
                  </span>
                ),
              )}
              {"\n"}
            </span>
          </span>
        ))}
      </code>
    </pre>
  );
}
