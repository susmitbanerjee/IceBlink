import type { ReactNode } from "react";
import { Route, Switch, useLocation } from "wouter";
import { useVersion } from "../api/useVersion";
import { AppShell } from "../components/AppShell";
import { Sidebar } from "../components/Sidebar";
import { VersionLabel } from "../components/VersionLabel";
import { ComingSoonScreen } from "../screens/ComingSoonScreen";
import { NotFoundScreen } from "../screens/NotFoundScreen";
import { OverviewScreen } from "../screens/overview/OverviewScreen";
import { QueriesScreen } from "../screens/queries/QueriesScreen";
import { allDestinations, destinationGroups } from "./destinations";
import styles from "./StudioLayout.module.css";

/** The destinations whose screens exist; the rest say they're coming. */
const SCREENS: Readonly<Partial<Record<string, () => ReactNode>>> = {
  "/": OverviewScreen,
  "/queries": QueriesScreen,
};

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
        {allDestinations.map((destination) => {
          const Screen = SCREENS[destination.path];
          return (
            <Route key={destination.path} path={destination.path}>
              {Screen === undefined ? <ComingSoonScreen title={destination.label} /> : <Screen />}
            </Route>
          );
        })}
        <Route>
          <NotFoundScreen />
        </Route>
      </Switch>
    </AppShell>
  );
}
