# VitaVoice tasks

## Docker preparation

- [x] Inspect the actual framework, scripts, production target, and environment handling.
- [x] Add Dockerfile, build-context exclusions, Compose configuration, and safe environment documentation without rebuilding or changing application code.
- [x] Statically validate Compose, public-only build arguments, port/startup, and secret exclusions; document that container execution remains unverified because Docker is unavailable and no rebuild was requested.

## Indian food catalogue (previous request, deferred while preparing Docker)

Preserve existing entries, nutrition calculations, AI extraction, manual logging, local storage, languages, and UI.

- [ ] Audit the current food references, extraction flow, and manual food selection.
- [ ] Add diverse North, South, East, West, and Northeast Indian foods with home-style serving sizes and complete nutrition estimates.
- [ ] Improve local and AI-assisted recognition without duplicates or changing reference nutrition into model output.
- [ ] Add focused tests for preserved entries, regional coverage, aliases, serving units, and macro calculations.
- [ ] Run the test suite and verify representative AI food logging in the app.
