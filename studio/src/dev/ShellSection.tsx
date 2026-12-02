import { destinationGroups } from "../app/destinations";
import { AppShell } from "../components/AppShell";
import { Button } from "../components/Button";
import { Dot } from "../components/Dot";
import { Mark } from "../components/Mark";
import { Metric } from "../components/Metric";
import { MetricStrip } from "../components/MetricStrip";
import { NavItem } from "../components/NavItem";
import { PageHeader } from "../components/PageHeader";
import { Search } from "../components/Search";
import { Sidebar } from "../components/Sidebar";
import { Tag } from "../components/Tag";
import { Wordmark } from "../components/Wordmark";
import { GallerySection } from "./GallerySection";
import styles from "./ShellSection.module.css";
import { Specimen } from "./Specimen";
import { SpecimenRow } from "./SpecimenRow";

/** The frame every screen sits in, as on the Studio v2 Overview board. */
export function ShellSection() {
  const footer = (
    <div className={styles.status}>
      <Dot tone="ok">Healthy</Dot>
      <span className={styles.lag}>Snapshot lag 7 s · read-only</span>
      <span className={styles.version}>iceblink 0.1.0 · illustrative data</span>
    </div>
  );
  const sidebar = (
    <Sidebar
      groups={destinationGroups}
      activePath="/"
      counts={{ "/catalog": "42" }}
      top={<Search label="Search Studio" shortcut={{ keys: "⌘K", aria: "Meta+K" }} />}
      footer={footer}
    />
  );
  return (
    <GallerySection
      number="06"
      title="Shell"
      description="Paper sidebar with a hairline edge; the active destination is a white tab with ink text."
    >
      <div className={styles.frame}>
        <AppShell sidebar={sidebar}>
          <PageHeader
            title="Overview"
            lead="acme-prod on ib-01 · read-only · AWS Glue in ap-south-1 · up 7 min"
            actions={
              <>
                <Button icon="connect">Connect a client</Button>
                <Button variant="primary" icon="plus">
                  New query
                </Button>
              </>
            }
          />
          <div className={styles.page}>
            <MetricStrip label="Today">
              <Metric label="Queries today" value="8,634" aside={<Tag tone="ok">+12%</Tag>} />
              <Metric label="p95 latency" value="1.9 s" aside="p50 1.1 s" />
              <Metric label="Freshness lag" value="7 s" aside="42 of 42 current" />
              <Metric label="Read from S3" value="2.4 GB" aside="0 bytes copied" />
            </MetricStrip>
          </div>
        </AppShell>
      </div>
      <SpecimenRow>
        <Specimen label="Nav item">
          <ul className={styles.items}>
            <li>
              <NavItem href="/sql" label="SQL" icon="sql" active={false} />
            </li>
            <li>
              <NavItem href="/sql" label="Hover" icon="sql" active={false} data-hover />
            </li>
            <li>
              <NavItem href="/sql" label="Focus" icon="sql" active={false} data-focus />
            </li>
            <li>
              <NavItem href="/" label="Active" icon="overview" active />
            </li>
            <li>
              <NavItem
                href="/catalog"
                label="Catalog with a long name"
                icon="catalog"
                count="18,446,744"
                active={false}
              />
            </li>
          </ul>
        </Specimen>
        <Specimen label="Mark · light">
          <Mark size="large" />
          <Wordmark size="large" />
        </Specimen>
        <Specimen label="Mark · dark">
          <span className={styles.dark}>
            <Mark tone="dark" size="large" />
            <Wordmark tone="dark" size="large" />
          </span>
        </Specimen>
      </SpecimenRow>
    </GallerySection>
  );
}
