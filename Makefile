# Studio's build (docs/adr/0016-studio-stack.md). The engine never needs these targets: Rust work
# goes through cargo and scripts/gate.sh alone.
#
# pnpm comes through corepack, which ships with the Node in studio/.node-version, at the version
# studio/package.json pins. Run make PNPM=pnpm to use a pnpm on PATH instead.
PNPM ?= corepack pnpm
IN_STUDIO := cd studio &&

.PHONY: studio-setup studio-dev studio-build studio-check

# Installs Studio's dependencies exactly as the lock file has them, and Playwright's Chromium.
studio-setup:
	$(IN_STUDIO) $(PNPM) install --frozen-lockfile
	$(IN_STUDIO) $(PNPM) exec playwright install chromium

# Serves Studio at http://127.0.0.1:5173/studio/ with live reload. /studio/api goes to the
# iceblink on 127.0.0.1:8123, the default [studio] http_listen.
studio-dev:
	$(IN_STUDIO) $(PNPM) run dev

# Type-checks and builds studio/dist, with brotli and gzip copies, for cargo build --features
# studio to bundle.
studio-build:
	$(IN_STUDIO) $(PNPM) run build

# Biome, tsc, Vitest, the build, Playwright with axe against the build, and the bundle budget.
studio-check:
	$(IN_STUDIO) $(PNPM) run check
