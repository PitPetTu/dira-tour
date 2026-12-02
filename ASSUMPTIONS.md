# Assumptions

## Version 2 (2.12.2026): rebuilt from on-site measurements
**Measured on site:** ceiling 265 / bulkheads 218 (206.5 deeper in the hallway), wall thicknesses (27 / 13 / 25),
the whole living-dining room (L1–L14), the kitchen (K1–K19), bedroom size and door position (R1, R2, R8),
safe-room size (M1, M2), floor 2, glazing facing west.

**Read from the new photos/videos (2.12.26):** the living room is L-shaped (confirmed by you): the dining part is about 185 cm
deeper than the TV area. The hallway opening is in the back wall of that deeper part, and the cream hutch stands
against the step wall. The oven tower faces the dining area, with the fridge in a niche beside the 258 cm kitchen window.
Also: white sliding wardrobe (bedroom), white 4-door wardrobe (safe room), hinged glass shower door, white entry and
terrace doors, frosted window above the guest-WC vanity.

**Still estimated (grey "~" on the drawing, listed in the measurement form):** hallway length and door positions,
both bathrooms, the bedroom and safe-room windows and doors, the sukkah balcony and the terrace.
The position of the bedroom/safe-room west facade and the space east of the guest WC are inferred.

---

## Version 1 (from the walkthrough video only)

The walkthrough video is a single handheld, wide-angle phone clip filmed at night. Where something
was not visible or could not be measured, these reasonable assumptions were made. Everything
geometric lives in `src/scene/plan.js` and `src/scene/furniture.js` and can be adjusted.

## Layout & dimensions
- **Scale** comes from standard references (80 cm doors, 2.60 m ceilings, 60×60 cm floor tiles,
  60 cm kitchen units, a 150×205 cm double bed). Expect roughly ±10–15 cm accuracy per wall.
- **Compass orientation is unknown.** The balcony and bedroom windows are assumed to face west;
  the sun direction (late afternoon, from the west-south-west) is chosen for nice light, not measured.
- **Only the rooms shown in the video are modelled:** living/dining, kitchen, balcony, hallway,
  one bedroom, the safe room, bathroom, guest WC and terrace. Spaces never shown (behind the WC,
  south of the safe room) are closed, solid volumes. If the apartment has more rooms, add them in `plan.js`.
- **Hallway length (≈7 m)** and the exact order of side doors are estimated from the corridor shots.
- **Front door** is placed on the east wall left of the plaster feature wall (0:16, 1:13); the
  stair landing behind it is invented.
- **Kitchen** is modelled as a main run on the east wall with a short return; the fridge and oven tower
  positions are inferred from 0:24–0:27.
- **Bathroom window** is a frosted tilt window on the wall shared with the living room in the video,
  so it is assumed to open onto a building light shaft.
- **Balcony awning** is shown deployed, as filmed; its slope and the 1.55 m low edge are estimated.
- **Terrace** parapet/wall heights (1.1 m west, 2.0 m south, 2.4 m east) and the pergola spacing are estimated.
- The apartment is placed on a 3rd floor (≈9 m up), based on the city view from the terrace.

## Finishes & furniture
- The video was shot at night under mixed artificial light; colours were white-balanced to daylight.
  The living-room sofa reads grey in some frames and beige in others, so a neutral taupe-grey was used.
- **Personal items and clutter are omitted** for a clean real-estate presentation: laundry,
  children's toys, mops/brooms, the commode chair, shopping cart, boxes, and TVs stored on the floor.
- Paintings are colour/composition impressions of the artworks seen, not copies.
- Only one nightstand is visible in the bedroom; that is what is modelled.
- Small items (kettle, air fryer, bottles, toiletries) approximate what is on the counters in the video.

## Text & numbers
- Room names, areas and highlights live in `public/tour.json`. Areas are computed from the plan
  (interior, wall-to-wall) unless you set `"area"` explicitly. They are approximations, not a survey.
- "≈95 m² built + ≈40 m² of balconies" on the start screen is an estimate; replace it with official figures.
- The apartment name ("The Pergola Terrace Apartment") is a placeholder. Change it in `tour.json`.
