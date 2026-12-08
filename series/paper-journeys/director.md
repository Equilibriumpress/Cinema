# Paper Journeys — Series Director Bible

## Series Vision
**Paper Journeys** celebrates architectural memory through tactile Three.js pop-up craftsmanship. Every episode opens an illustrated linen folio on a warm studio workbench and brings an iconic city to life through physically plausible hinged paper folds.

## Visual Identity & Material Rules
- **Cardstock Materiality**: Heavy 300gsm matte cotton paper (`roughness: 0.86`, subtle procedural fiber canvas bump/albedo texture). Never glossy plastic.
- **Studio Lighting Rig**: Warm golden directional key light casting crisp soft-edged paper shadows, paired with cool slate-blue hemisphere fill and studio `RoomEnvironment` reflections.
- **Palette**: Warm ivory paper (`#F4EFE4`), architectural terracotta (`#C45B3E`), canal slate blue (`#3A637C`), heritage ochre (`#D99B43`), and charcoal ink (`#242A36`).

## Episode 01: Amsterdam in Paper (`productions/amsterdam-in-paper/`)
- Features stepped-gable canal houses (Herengracht), arched brick Magere Brug bridge, gliding canal boat, red Dutch bicycle, and warm evening window cutouts.

## Adding Episode 02+ (Zero Core Studio Edits)
External agents (ChatGPT via GitHub) add subsequent episodes simply by creating a new folder under `productions/<city>-in-paper/` with:
- `"seriesId": "paper-journeys"`
- `"episodeNumber": 2` (or next sequential integer)
- `"styleId": "paper-popup"`
- `"rendererId": "threejs"`

Cinema Studio's Vite glob registry automatically detects the new folder, links it under **Paper Journeys**, orders it by `episodeNumber`, and makes it playable and exportable to MP4 immediately after deployment.
