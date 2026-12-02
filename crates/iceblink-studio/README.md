# iceblink-studio

Serves Iceblink Studio under `/studio` on its own loopback listener: the single-page app's files
from `studio/dist` (bundled in by the `bundle` feature), its API under `/studio/api/v1/` with
sign-in and sessions (docs/studio-api.md), and Studio's security headers on every answer.

Must never: write, delete or commit user tables or objects, read files at runtime, answer
without its security headers, or serve data to a handler without an `AuthedPrincipal`.
