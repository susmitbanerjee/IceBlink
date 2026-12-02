import { Route, Switch, useLocation } from "wouter";
import { useVersion } from "../api/useVersion";
import { AppShell } from "../components/AppShell";
import { Sidebar } from "../components/Sidebar";
import { VersionLabel } from "../components/VersionLabel";
import { ComingSoonScreen } from "../screens/ComingSoonScreen";
import { NotFoundScreen } from "../screens/NotFoundScreen";
import { allDestinations, destinationGroups } from "./destinations";
import styles from "./StudioLayout.module.css";

/** The Studio shell: the sidebar, and the screen for the current path. */
export function StudioLayout() {
  const [location] = useLocation();
  const version = useVersion();
  const sidebar = (
    <Sidebar
      groups={destinationGroups}
      activePath={location}
      footer={
        <p className={styles.footer}>
          <VersionLabel state={version} />
        </p>
      }
    />
  );
  return (
    <AppShell sidebar={sidebar}>
      <Switch>
        {allDestinations.map((destination) => (
          <Route key={destination.path} path={destination.path}>
            <ComingSoonScreen title={destination.label} />
          </Route>
        ))}
        <Route>
          <NotFoundScreen />
        </Route>
      </Switch>
    </AppShell>
  );
}
