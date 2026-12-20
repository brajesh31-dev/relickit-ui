# Wayfinder: the prototype gate

One physical object, one job: a route is selected when the needle finds its detent, not when a finger first moves. The rest of the instrument serves that gesture. It is not a set of three menu buttons with decoration.

| Original looked at | What is carried forward | What is different here |
| --- | --- | --- |
| Moon Gate | A gesture has a buildup, a point of contact, and a visible payoff. | A detent commits the value, then a surveyed route travels outward. No gate or hold confirmation. |
| Seeing Pool | The layers form a single object and the drag has a clear physical focal point. | The parchment and carved seals stay still; a separate rendered brass needle swivels over them. |
| Lock | Face metal, brass edges, wood, and real recesses have distinct reflections. The moving part seats into its catch. | An original open survey plate, not lock hardware. Position is one of three choices, not a toggle. |

## Choreography

| Phase | Behavior |
| --- | --- |
| Idle | No decorative loop. The most recently committed route is legible without motion. |
| Aim | The body is grounded. Turning the needle previews the nearest seal without emitting a value change. |
| Contact | A spring seats the needle; contact is recognized within four degrees after 82 ms, with a 420 ms cap under interrupted frames. |
| Payoff | A 390 ms trace follows the surveyed ink, then the matching enamel seal catches the light. Optional dry brass tick and short pitched response are timed to contact. |
| Cancel and reverse | Escape or a lost gesture restores the committed route silently. The same geometry and spring run clockwise and counterclockwise. |
| Still | Reduced motion updates the image, named destination, and form value immediately. |

## Production

The backing, bevels, bezel, inlaid lines, screw slots and terrain were modeled in Blender. The body and needle have separate transparent renders through a shared calibrated camera; the model exports the pivot, seals, and route coordinates. There is no stock image, movie artwork, copied prop, or generated frame. The only sound is local synthesis, opt-in and without a network fetch. The technical drawings and renders are original to this component, not substitutes for existing RelicKit assets.
