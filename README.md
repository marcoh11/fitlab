# fitlab

3D mannequin fitting room that runs entirely in the browser.

## License

fitlab uses two licenses depending on the type of content:

| Content | License |
| --- | --- |
| Source code (`src/`, `scripts/`, configuration) | [AGPL-3.0-or-later](LICENSE) |
| 3D assets, textures and images (`assets-src/`, `public/models/`, …) | [CC BY-SA 4.0](LICENSES/CC-BY-SA-4.0.txt) |

The exact mapping is declared in [`REUSE.toml`](REUSE.toml). Third-party assets
and their licenses are listed in [`CREDITS.md`](CREDITS.md).

**Network use:** under AGPL §13, anyone who modifies fitlab and makes it
available to users over a network must offer those users the corresponding
source code. The official site links to this repository in its footer.

**Trademark:** these licenses do not grant any rights to the name "fitlab" or
its logo. Forks must use a different name and branding.

Copyright © 2026 Marco Huanca.

## Development

Requires [bun](https://bun.sh).

```bash
bun install
bun run dev          # http://localhost:4321/es/studio/
bun run build        # static site in dist/
```

## 3D assets

The mannequins come from the MakeHuman base mesh via Blender + the MPFB add-on,
generated headless (no manual modeling):

```bash
brew install --cask blender
/Applications/Blender.app/Contents/MacOS/Blender --online-mode --command extension sync
/Applications/Blender.app/Contents/MacOS/Blender --online-mode --command extension install --enable mpfb
bun run assets:body   # assets-src/body/mannequin-{male,female}.glb
bun run assets:build  # optimized + budget-checked into public/models/
```

`assets:build` fails if any GLB exceeds its size or triangle budget.
