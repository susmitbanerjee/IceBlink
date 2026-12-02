# Iceblink Studio

The browser view over Iceblink, bundled into the `iceblink` binary by its `studio` feature and
served under `/studio` (docs/adr/0016-studio-stack.md). Must never: write anything but the
user's own notebooks, see rows the user couldn't see from psql, or fetch from outside its origin.

Needs Node (`.node-version`); pnpm comes through corepack. From the repository root: `make
studio-setup` once, then `make studio-dev` (http://127.0.0.1:5173/studio/, API proxied to
iceblink on 127.0.0.1:8123; the Whiteout gallery is at /studio/dev/gallery, dev builds only),
`make studio-build` and `make studio-check`.
