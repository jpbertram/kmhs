# Full mission source register
M1 formation integration only; this register will expand with later milestones.

| Item | Classification | Value / evidence |
| --- | --- | --- |
| Formation relative topology | PUBLISHED | Existing `reference/FORMATION-ARCHIVE-RECONCILIATION.md`, Formations025.pdf printed p24; distances not established by diagram. |
| Horizontal slot scale | ESTIMATED | 4 m per existing diagram unit, reused from `turn-parameters.js`; not measured historical spacing. |
| Vertical slot scale | ESTIMATED | 30.48/14 m per diagram unit; nominal 100 ft box stagger, individual station spacing inferred. |
| Return spread | ESTIMATED | Existing 1 to 1.55 factor over mission fraction .92 to .96; presentation of stragglers, not recorded individual tracks. |
| Return longitudinal straggle | ESTIMATED | Up to 120 m, deterministic aircraft-identity hash; no historical individual displacement claim. |
| Nominal formation airspeed | ESTIMATED | Existing 105 m/s for curvature/bank calculation; not aircraft-specific performance validation. |
| Metre conversion | ESTIMATED | Local projection at latitude 51.4 deg, 111195 m/degree; vertical scale 7010/115 m/scene unit. Legacy terrain and aircraft display scaling remain nonuniform. |
| Formation derivative interval | ESTIMATED | Existing numerical difference 0.25 m in `formation-kinematics.js`; numerical method, not evidence of aircraft behavior. |
| Minimum numerical separation gate | ESTIMATED | Half published B-24 span, not a documented operational spacing rule. |
| B-24 wingspan | PUBLISHED | 110 ft, Society catalog linked in `turn-parameters.js`; production-block geometry not yet verified. |
| Gravity for bank estimate | PUBLISHED | Conventional standard gravity 9.80665 m/s², existing parameter register links NIST. |
| Full route and crash coordinates | ESTIMATED | Existing route, coordinate and timeline provenance in `reference/ONEDRIVE-ARCHIVE-ROUTE-REVIEW.md` and `reference/CRASH-COORDINATE-PROVENANCE.md`; not newly validated by formation gate. |

| Forward endpoint route | ESTIMATED | Initial circular arc and tangent approach, 2500 m radius, chosen shortest valid tangent candidate. Geometric method: https://lavalle.pl/planning/node821.html (forward bounded-curvature primitives); not evidence of a historical maneuver. |
| Route duration | ESTIMATED | Path length divided by aircraft's reconstructed entry velocity in legacy cue units; maintains initial horizontal momentum. It is not documented time-to-impact. |
| Descent profile | ESTIMATED | Cubic smoothstep from hit altitude to unchanged endpoint elevation; no damaged-aircraft glide-polar validation. |
| Roll transition length | ESTIMATED | 200 m at route arc boundaries, graphical roll smoothing, not a validated control model. |
| Curvature finite difference | ESTIMATED | 5 m interval to reduce cancellation at large map coordinates; convergence is checked against analytic circular paths. |

The actual mission now uses metre-based formation sampling and forward geometric endpoint approaches. This does not make departures, loss descent/damage mechanics, fighter paths, terrain scaling or aircraft models physically validated. No casualty, crash coordinate or historical loss event was changed. Reconstructed connecting turns must not be interpreted as eyewitness descriptions.

| Measured mesh map fit | ESTIMATED | Imported/procedural native bounding width is fit to catalog span using the local horizontal map metric. Mesh proportions are preserved; vertical terrain exaggeration is NOT an SI world-frame conversion. |
| Mustang map span | PUBLISHED | 37 ft, P-51D catalog: https://www.nationalmuseum.af.mil/Visit/Museum-Exhibits/Fact-Sheets/Display/Article/196263/north-american-p-51d-mustang/ — actual participating production variants remain unverified. |
| German fighter map spans | ESTIMATED | FW190 10.51 m and Bf109 9.92 m are reconstruction fit values pending variant-specific verification; not catalog claims established this session. |
| Return landing envelope | ESTIMATED | Smoothstep over route fractions .975–1; inferred pacing, not documented landing profiles. Uses actual rendered-mesh support depth and runtime terrain height if DEM is available. |
| Fallback ground height | ESTIMATED | Existing render-terrain minimum .6 scene units; not a surveyed Tibenham elevation. DEM-backed positions still require runtime verification. |
| Extended playback end | ESTIMATED | Full route ends at original 300 s cue, but remaining reconstructed loss/departure paths can keep running. Current maximum 2886.479 playback seconds is provisional and NOT a historical duration. UI and playback pacing still require review. |
| Initial loss/departure attitude | ESTIMATED | Preserves actual runtime entry velocity, pitch and bank. Vertical Hermite slope is from the authored route, not an independently documented damage response. |

## Undercast (crew views, 22 December 2026)

| Item | Value | Label | Source |
|---|---|---|---|
| Cloud tops | 6,500 ft (drawn) | DOCUMENTED range 6,000-7,000 ft | https://kasselmission.org/mission/overview : thick undercast, base about 3,000 ft, tops 6,000-7,000 ft |
| Cover | 9/10 | DOCUMENTED | Mercer crew account, "flying above a 9/10 overcast"; other crews recall 10/10 (`reference/society-crew-cms-snapshot.json`) |
| Fighters rising from cloud | not animated | DOCUMENTED, conflicting | Several accounts have them coming up through or from the cloud below; others from high cloud behind, or from above |
| Cloud shapes and where breaks fall | seeded pattern | ESTIMATED | No photograph or chart located |
| Western edge, 4.5-7 degrees E | fades in/out | ESTIMATED | Crews also report 10/10 undercast during assembly over England; that is NOT yet drawn |
| Relief from the seats | true proportion | DERIVED | Map relief is drawn about 12 times too tall against distance; corrected in crew views only |
| Ground tones without satellite imagery | muted fields, woods, sea | ESTIMATED | Presentation only |



## Formation B-24 exterior and markings (23 December 2026)

| Item | Value | Label | Source |
|---|---|---|---|
| Span, fin height, engine spacing, leading-edge sweep | 110 ft, 12 ft, 11 ft 1 in and 25 ft 7 in, 3 deg 30 min | DOCUMENTED | AN 01-5E-2, Museum of Flight node 30802; checked by `test-b24h-exterior.js` |
| Cockpit canopy: five windscreen panes, hinged corner vents, upper row, long side window with divider, roof panes, roof flush with fuselage | arrangement | DOCUMENTED; pane sizes ESTIMATED from drawings and photographs | AN 01-5E-2 three-view, AN 01-5EC-1 figure 3; American Air Museum photographs of 42-95078, 42-94810, 42-50811, 44-10511 |
| Skin between measured stations, turret outlines | drawn | ESTIMATED | Not museum-grade |
| Previous model | replaced | DERIVED | `km-b24-olive.glb` carried "Diamond Lil" art, a glass nose and another group's tail; its outer leading edges were lost in compression |
| Black tail, white horizontal stripe, black letter | all ships | DOCUMENTED for the group; proportions ESTIMATED | 445th BG tail records, 44-10511 |
| Squadron codes and aircraft letters | 31 of 35 letters | DOCUMENTED | `reference/NOSE-ART.md`; Elder's N is from b24bestweb and one list gives IS instead of RN |
| Letters for Reynolds, Jones, Mowat, Fromm | blank stripe | UNKNOWN | Not found |
| Paint finish, 13 ships | 7 olive, 6 bare metal | DOCUMENTED | Photographs listed in `reference/FINISH.md`; Warman and Sollien are disputed there |
| Paint finish: Bruland, Chilton, Schaen | bare metal | DOCUMENTED | American Air Museum aircraft records |
| Paint finish, other 19 ships | 17 bare metal, 2 olive (Carrow, Seeds) | ESTIMATED | Inferred from production block, `reference/FINISH.md` |
| Circle F colours | black circle, silver F on metal; white circle, dark blue F on olive | DOCUMENTED for five ships, applied to all | American Air Museum records for 44-10511, 42-95078, 42-95128, 42-95210, 42-94810 |
| Lettering style, code position, code and serial colours on olive ships | drawn | ESTIMATED | |
| Nose art | not drawn | - | Names known, artwork not confirmed |


## Ground, sun and break-up (23 December 2026)

| Item | Value | Label | Source |
|---|---|---|---|
| Ground picture | Sentinel-2 cloudless 2017 | DOCUMENTED place, MODERN date | EOX IT Services GmbH, contains modified Copernicus Sentinel data 2017, CC BY 4.0. Towns, roads and field sizes are 2017, not 1944 |
| Colour grading, sea tone | `tools/ground-imagery.py` | ESTIMATED | Presentation |
| Strips, furrows, hedges, lanes, trees, farms | drawn, steered by the picture | ESTIMATED | Not a record of any real field or farm |
| Hill height | same scale as aircraft height | DERIVED | Was a further 1.55 times too tall. Peaks far from the route are smoothed |
| Sun height and bearing | 30.5 deg, 141 deg at the attack | DERIVED | Solar position for 27 September 1944 from the on-screen clock; British time UTC+1, German time UTC+2 |
| Tail lost: Chilton, Carrow, Brent, Walther, Bolin; both wings: Seeds; left wing tip: Hansen; right rudder: French | cut from the ship's own skin | DOCUMENTED part, ESTIMATED tear line | Crew accounts, `aircraft-damage-data.js` |
| Other parts lost by Bolin, Potts, Bruce, Hansen | drawn | INFERRED | Accounts say the ship exploded, not which parts went |
| How torn parts fly, and exactly when | drawn | ESTIMATED | |

## Formation B-24 nose (outside M1 scope, at JP's request, 2026-12-23)

`tools/b24h-exterior/nose.py` builds the nose forward of display station -96: turret cover, ledge, deep chin, slanted bombardier's window, pitot masts and the navigator's side window. Read from the AN 01-5E-2 side views and photographs of 42-50811, 42-94810, 42-95078 and 41-29579. Every offset is ESTIMATED to about 5 cm. The blown-out navigator's window is shown on ships typed B-24H and a flat one on the J; only the four photographed ships are confirmed, the rest are ESTIMATED from type. The turret is a plain cover with plain rods. The top, tail and ball turrets have not been compared with photographs.
