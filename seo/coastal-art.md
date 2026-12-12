# Jupiter Power Wash illustration guide

[View the fleet reference](../images/brand/jpw-electric-fleet-720.webp) · [Open the prompt set](coastal-prompts.json) · [Browse web assets](../images/coastal)

Use the original electric fleet scene to set the light, colors and detail. The family beach portrait is a separate photograph. Treat the artwork here as illustrative examples. None documents a customer job.

| Services and places | | |
| --- | --- | --- |
| ![Home exteriors](../images/coastal/villa-660.webp) | ![Driveways](../images/coastal/driveway-540.webp) | ![Patios](../images/coastal/patio-540.webp) |
| [Home exteriors](../images/coastal/villa-1200.webp) | [Driveways](../images/coastal/driveway-960.webp) | [Patios](../images/coastal/patio-960.webp) |
| ![Pool enclosures](../images/coastal/cage-540.webp) | ![Sidewalks](../images/coastal/sidewalk-540.webp) | ![Fences](../images/coastal/fence-540.webp) |
| [Pool enclosures](../images/coastal/cage-960.webp) | [Sidewalks](../images/coastal/sidewalk-960.webp) | [Fences](../images/coastal/fence-960.webp) |
| ![Windows](../images/coastal/windows-540.webp) | ![Storefronts](../images/coastal/commercial-540.webp) | ![Car wash](../images/coastal/car-540.webp) |
| [Windows](../images/coastal/windows-960.webp) | [Storefronts](../images/coastal/commercial-1080.webp) | [Car wash](../images/coastal/car-960.webp) |
| ![Dusty panels](../images/coastal/solar-before-540.webp) | ![Solar panels](../images/coastal/solar-after-540.webp) | ![Hand cleaning](../images/coastal/solar-care-540.webp) |
| [Dusty panels](../images/coastal/solar-before-1080.webp) | [Solar panels](../images/coastal/solar-after-1080.webp) | [Hand cleaning](../images/coastal/solar-care-960.webp) |
| ![Outdoor leak sensor](../images/coastal/sensor-540.webp) | ![Hose bib](../images/coastal/taps-540.webp) | ![Crew shirt](../images/coastal/crew-540.webp) |
| [Outdoor leak sensor](../images/coastal/sensor-960.webp) | [Hose bib](../images/coastal/taps-960.webp) | [Crew shirt](../images/coastal/crew-960.webp) |
| ![Owner illustration](../images/coastal/owner-492.webp) | ![Pool patio](../images/coastal/pool-720.webp) | ![Sample deck buildup](../images/coastal/pool-before-720.webp) |
| [Owner illustration](../images/coastal/owner-900.webp) | [Pool patio](../images/coastal/pool-1350.webp) | [Sample deck buildup](../images/coastal/pool-before-720.webp) |
| ![Front walk](../images/coastal/walkway-840.webp) | ![Sample walkway buildup](../images/coastal/walkway-before-840.webp) | ![Loxahatchee](../images/coastal/river-480.webp) |
| [Front walk](../images/coastal/walkway-840.webp) | [Sample walkway buildup](../images/coastal/walkway-before-840.webp) | [Loxahatchee](../images/coastal/river-840.webp) |
| ![Jupiter beach](../images/coastal/beach-480.webp) | ![Inlet Colony](../images/coastal/inlet-480.webp) | ![Intracoastal](../images/coastal/harbor-480.webp) |
| [Jupiter beach](../images/coastal/beach-840.webp) | [Inlet Colony](../images/coastal/inlet-960.webp) | [Intracoastal](../images/coastal/harbor-840.webp) |
| ![Tequesta](../images/coastal/garden-lanai-480.webp) | ![Jupiter Island](../images/coastal/modern-drive-480.webp) | ![Juno Beach](../images/coastal/covered-lanai-480.webp) |
| [Tequesta](../images/coastal/garden-lanai-960.webp) | [Jupiter Island](../images/coastal/modern-drive-960.webp) | [Juno Beach](../images/coastal/covered-lanai-960.webp) |
| ![Palm Beach Gardens](../images/coastal/paver-drive-480.webp) | ![Abacoa](../images/coastal/pool-deck-480.webp) | ![Admiral’s Cove](../images/coastal/pool-terrace-480.webp) |
| [Palm Beach Gardens](../images/coastal/paver-drive-960.webp) | [Abacoa](../images/coastal/pool-deck-960.webp) | [Admiral’s Cove](../images/coastal/pool-terrace-960.webp) |

## Art direction

- Use clear morning light, palm shadows, ivory stucco, emerald trim and small yellow accents. Change the viewpoint to emphasize the surface or service.
- Keep the subject within the center of the composition. Service cards use 3∶2, subpage headers use an arched 4∶3 crop, and neighborhood tiles use 16∶9.
- Show the electric SUV and compact washer. Keep the supplied JPW vector lockups and app icons for brand marks. Use the official vector files for production apparel.
- Keep an illustration caption near each group and describe the subject in the image alternative text. Use independent, labeled examples for the sample report. Actual customer reports contain written visit data.
- The neighborhood illustrations follow the supplied property references. The original images remain available in the repository.

## Production

The series contains 30 AI-generated illustrations exported as 57 WebP files. The prompt set records references in order. A scene name in the references points to the corresponding earlier image. Concatenate the shared prefix, when present, and the scene prompt. The exterior study was an intermediate input to the villa scene. Only the final web exports are in this directory.

Use the width suffix as the actual pixel width. Export with metadata removed, WebP method 5 and quality 77 through 540 pixels or 79 for larger files. Reserve the intrinsic dimensions, use responsive sources and defer offscreen art. When a neighborhood changes, edit the generator and run `python3 scripts/build_neighborhoods.py`. Run `npm run build` for the image, link, form and service checks.
