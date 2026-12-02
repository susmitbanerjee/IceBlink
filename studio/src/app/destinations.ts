import type { IconName } from "../components/Icon";

/** A place in Studio the sidebar links to. */
export interface Destination {
  /** Path under /studio, such as "/sql". */
  readonly path: string;
  readonly label: string;
  readonly icon: IconName;
}

/** Destinations shown together, under an optional heading. */
export interface DestinationGroup {
  readonly heading?: string;
  readonly destinations: readonly Destination[];
}

/** The sidebar, in order, as the Studio boards lay it out. */
export const destinationGroups: readonly DestinationGroup[] = [
  {
    destinations: [
      { path: "/", label: "Overview", icon: "overview" },
      { path: "/sql", label: "SQL", icon: "sql" },
      { path: "/catalog", label: "Catalog", icon: "catalog" },
      { path: "/queries", label: "Queries", icon: "queries" },
    ],
  },
  {
    heading: "Govern",
    destinations: [
      { path: "/access", label: "Access", icon: "access" },
      { path: "/connect", label: "Connect", icon: "connect" },
    ],
  },
];

/** Every destination, in sidebar order. */
export const allDestinations: readonly Destination[] = destinationGroups.flatMap(
  (group) => group.destinations,
);
