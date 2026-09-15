# Lion Land — developer quickstart
Requirements: Node >= 20. Nothing else. There are zero external packages.

    node tools/lionland.js bootstrap   # check runtime, make a local world, build the page
    node tools/lionland.js dev         # build + serve on http://127.0.0.1:4173
    node tools/lionland.js diagnose    # machine-readable status; exit 1 if not ready
    node tools/lionland.js gate        # every battery + battery-completeness + clean tree
    node tools/lionland.js clean       # delete local synthetic data (source untouched)

Settings come from environment variables (see `.env.example`): `LIONLAND_PROFILE`,
`LIONLAND_HOST`, `LIONLAND_PORT`, `LIONLAND_DATA_DIR`. Profiles: `local`, `test`,
`demo` are servable; `staging-contract` and `production-disabled` describe a
contract and are **refused** by the server on purpose.

Everything external is off and cannot be turned on here: real multiplayer,
external report delivery, production auth, Captain production runtime, GPS,
camera, AR, VR, money, and every cross-system bridge. Setting one to `ON`
produces a config error, because no provider exists and a fake success would be
worse than a refusal.

Data is synthetic. No accounts, no network calls, no real children.
