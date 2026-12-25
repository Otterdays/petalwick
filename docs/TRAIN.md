# The Starfall Express: specification

Our own magical midnight winter express: a grand old steam engine in deep midnight blue and warm gold, lit windows, a big
warm lamp, bells and cocoa. Snow and stars travel with it, even over a summer meadow. It is ours: no names, characters,
music, numbers or looks from any film or book, and no tickets of any kind. Riding is free and nothing is ever lost.

Marks: `[x]` done and checked, `[~]` partly, `[ ]` not done.

## A. Architecture
1. [ ] `src/world/rail/line.js` is pure maths: a closed spline measured by arc length, with height, banking and frames.
2. [ ] `src/world/rail/routes.js` holds data only: control points, stations, crossings, names.
3. [ ] `src/world/rail/earth.js` builds mounds, retaining walls and the solids that make them walkable.
4. [ ] `src/world/rail/track.js` builds ballast, sleepers and rails.
5. [ ] `src/world/rail/works.js` builds viaducts, bridges, ledges, snow arches and crossings.
6. [ ] `src/world/rail/stations.js` builds stations.
7. [ ] `src/world/rail/index.js` has `layoutRail(world, star)`, the registry of built lines and the place names.
8. [ ] `src/actors/rail/engine.js` and `carriages.js` hold the rigged models.
9. [ ] `src/game/rail/` holds `train.js`, `ride.js`, `service.js`, `effects.js` and `index.js` (`class Rail`).
10. [ ] A second line is added by adding one entry to `routes.js`; no other file changes for the track to appear.
11. [ ] A second train is added by one entry naming its line, start and cars (as far as bone rows allow).
12. [ ] A station is added by one entry: id, name, picture and where it lies on the line.
13. [ ] Everything under `src/world`, `src/actors` and `src/game` runs in Node without a DOM.
14. [ ] Shared files change by hooks only: world layout, game, station names, palette.
15. [ ] No dependencies, no asset files, no saved state (the train's place is not in the save).

## B. Route
16. [ ] One grand closed loop, longer than 1,500 m.
17. [ ] Eight stations: Buttercup Meadow, Sweetwhirl Shore, Pearly Cove, Sugarfrost Ledge, Lindenlight, Moonpetal
   Shore, Whisperwood and Coral Shore.
18. [ ] Long stretches run over the first island on low grassy mounds.
19. [ ] Over the sea the line keeps 240 to 265 m from the middle (close to 252), passing the far isles.
20. [ ] It goes round Sugarfrost Peak on a snowy ledge.
21. [ ] It crosses all six causeways well above them.
22. [ ] It keeps 45 m clear of the castle and its tower.
23. [ ] No building, spot, lantern, ride or place is moved or removed.
24. [ ] At most about 70 trees, bushes, rocks and shells within 5 m of the track are left out, filtered once.
25. [ ] The ground itself does not change: everything is a prop with solids that sits on the land.
26. [ ] Stars near the line stay collectable.

## C. Track geometry
27. [ ] Gauge 1.5 m between rail centres.
28. [ ] Rails have a shaped head, web and foot, 0.16 m tall, glossy steel with a lighter running face.
29. [ ] Sleepers 2.5 x 0.14 x 0.28 m, every 0.75 m near, rounded tops, two tones.
30. [ ] Rail chairs or bolts show on sleepers near by.
31. [ ] Ballast bed: flat crown 3.0 m wide, sloped shoulders, speckled lilac-grey stones.
32. [ ] No curve tighter than 30 m radius.
33. [ ] No slope steeper than 5.6 %.
34. [ ] No kink in the height: the change of slope is smoothed over at least 18 m.
35. [ ] Banking follows curvature, at most 0.075 rad, outer rail high, eased in and out over 20 m.
36. [ ] Every station stretch is dead level.
37. [ ] Position, slope and banking are continuous round the whole loop, including the join.
38. [ ] The line is addressed by distance: equal steps of `s` are equal steps on the ground.
39. [ ] Track has three levels of detail; far away it is a clean ribbon with no thin flickering triangles.

## D. Embankments
40. [ ] On land the rail stands 1 to 2.5 m above the ground (more only where a slope or crossing demands).
41. [ ] Mounds have rounded grass sides in the isle's own greens.
42. [ ] A stone foot (rounded boulders) edges the mound.
43. [ ] Flowers grow on the slopes in the brand colours.
44. [ ] Small arched stone drains pierce long mounds here and there.
45. [ ] Where the land stands higher than the rail beside it, a stone retaining wall with a cap holds it back.
46. [ ] Mounds are walkable: steps of at most 0.6 m from the ground to the top, both sides.
47. [ ] No crawl space or pocket under a mound can trap a child.
48. [ ] Meadow flowers do not poke through the track.

## E. Bridges, viaducts and ledges
49. [ ] Over the sea the line runs on a viaduct of rounded arches about every 12 m.
50. [ ] Piers are tapered, with a plinth at the water and a capital under the deck.
51. [ ] The deck has a stone cornice and a low parapet with posts.
52. [ ] Lanterns on the parapet every 24 m glow at night.
53. [ ] Causeway bridges leave at least 4.8 m clear air above the road, and the rail is 6 m or more above it.
54. [ ] No pier stands within 5 m of a causeway path's middle.
55. [ ] Boats and swimmers pass between the piers.
56. [ ] The peak ledge stands on stone corbels and piers against the snow.
57. [ ] Snow arches with icicles and lamps make a gallery on the ledge, high and wide enough for the train.
58. [ ] Bridges, piers and arches face outward everywhere (no missing sides).

## F. Crossings with roads and causeways
59. [ ] Causeways pass under arched bridges wide enough for two cars.
60. [ ] Two friendly crossings let children walk over the mounds, with plank steps and little striped gates.
61. [ ] The gate arms lower and a soft bell rings when the train comes near, and lift when it has gone.
62. [ ] The train waits for anybody on a crossing.
63. [ ] Cars and ponies can get past the line everywhere it crosses a way.

## G. Stations
64. [ ] A platform at floor height, 3.4 m wide and at least 40 m long, step-free onto the carriages.
65. [ ] Ramps or stairs climb to it in steps of at most 0.3 m, with handrails; sea halts have stairs from the causeway.
66. [ ] A canopy with scalloped edge, posts and hanging lanterns.
67. [ ] A sign with the station's own picture and colour, readable without reading.
68. [ ] A bell post: pressing it calls the train.
69. [ ] Benches, lamps, flower tubs, luggage.
70. [ ] A cocoa cart at the meadow station.
71. [ ] Each station has its own colour and emblem.

## H. Signals and scenery
72. [ ] A signal by each station shows with its arm and lamp that the train is coming.
73. [ ] Little round mile stones with stars mark the way.
74. [ ] Snow friends stand beside the ledge.

## I. Locomotive, outside
75. [ ] Boiler with layered gold bands, standing proud of a midnight blue barrel.
76. [ ] Rivets along bands, smokebox and tank.
77. [ ] Smokebox with a domed front door, hinge straps and a handle.
78. [ ] Flared chimney with a gold crown.
79. [ ] Steam dome, sandbox and safety valves.
80. [ ] A brass whistle and a swinging bell on a yoke.
81. [ ] Cab with arched windows, gold trim and a curved roof.
82. [ ] A big warm headlamp in a gold housing with a star above.
83. [ ] A soft rounded cowcatcher: curved gold bars, no spikes, and round padded buffers.
84. [ ] Spoked driving wheels with tyres, hubs and counterweights; three driving axles.
85. [ ] A leading bogie and a trailing axle.
86. [ ] Side rods and main rods, crossheads, cylinders and valve gear.
87. [ ] Running boards, steps, handrails.
88. [ ] A tender with flared tank sides, heaped sparkling coal, its own two bogies, lamps and a gold star emblem.
89. [ ] Lit cab with a firebox door and glowing embers, gauges and levers.
90. [ ] At most 45,000 vertices at full detail over engine and tender; about 9,000 for the far version.

## J. Carriages
91. [ ] Five carriages of four kinds: two sleepers, a dining car, an observation car and a starlight caboose.
92. [ ] Each has softly rounded sides, gold lining, lit arched windows a child can be seen through, and a curved roof.
93. [ ] Sleeper: bunks with quilts and pillows, curtains, little lamps, a rug.
94. [ ] Dining car: tables with cloths and cups, chairs, a cocoa counter with an urn.
95. [ ] Observation car: a glass roof (gold ribs) and seats facing out.
96. [ ] Caboose: a raised lookout, an open rear platform with railing, a tail lamp and a turning star.
97. [ ] Gangways join the cars: a child walks from end to end of the train.
98. [ ] Each carriage 8,000 to 14,000 vertices near and about 2,000 far.
99. [ ] The roof of a carriage (or cab) with a child inside lifts away, so every camera sees them.

## K. Motion
100. [ ] Wheel turn matches the distance travelled.
101. [ ] Rods stay on their crank pins in every position (the two sides a quarter turn apart).
102. [ ] Each car rides on two bogie points on the line, so it takes curves and slopes correctly.
103. [ ] Bogies steer to the track under them.
104. [ ] A gentle sway and rock that grows with speed.
105. [ ] The train eases out of stations and eases in, with no jerk.
106. [ ] The bell swings before leaving.

## L. Smoke, steam, sparks and snow
107. [ ] Puffs from the chimney keep time with the wheels, with little stars among them.
108. [ ] Steam at the cylinders when starting and stopping.
109. [ ] Sparks at the driving wheels when pulling away.
110. [ ] Snow swirls round the train wherever it is.
111. [ ] Frost flowers bloom on the rails behind it and fade after a few seconds.
112. [ ] Effects cost nothing when nobody is near.

## M. Light by day and night
113. [ ] Windows, lamps and station lanterns glow warm at night.
114. [ ] The headlamp throws a soft glow ahead.
115. [ ] It reads well at noon, sunset and night.

## N. Sound
116. [ ] Chuffing with the wheels, a whistle, a bell and a creak, quiet and guarded if a sound is missing.
117. [ ] Sounds play only for children close enough to see it.

## O. Riding
118. [ ] Board at a station by the door prompt; the hop into the carriage is animated.
119. [ ] Jump into a slow train and you are aboard.
120. [ ] Seats at the windows; stand up by walking.
121. [ ] Walk about inside, through every car and onto the open platform, without passing through furniture.
122. [ ] Cocoa in the dining car.
123. [ ] In the cab: pull the whistle, ring the bell, choose fast or slow. Nothing can derail it.
124. [ ] Hop off at any time, at any speed, and glide away.
125. [ ] Friends anywhere aboard see each other.
126. [ ] Five children and more ride together.

## P. Controls
127. [ ] One button does the thing in front of you, shown with its picture.
128. [ ] Hop off is the same button as for every other ride; jump leaps out.
129. [ ] Walking and looking use the same sticks as on foot.

## Q. Camera
130. [ ] Aboard the engine: wide and calm behind the cab, showing engine, smoke and the land in curves.
131. [ ] Aboard a carriage: looks down into the car, three-quarters, with the view passing outside.
132. [ ] The camera moves with the train without lagging or shaking.
133. [ ] The shared (merged) view works with everybody aboard.

## R. Co-operation
134. [ ] Anybody may drive, ring or whistle; nothing one child does can spoil another's ride.
135. [ ] A train called from a station comes without throwing anybody off.
136. [ ] A child leaving the game aboard leaves no ghost behind.

## S. Safety
137. [ ] The train slows and stops softly before anybody on the track, and rings.
138. [ ] People, ponies, cars and Puffkins that are in the way are nudged gently aside.
139. [ ] Nothing can get stuck on the line: a blocked train frees the way within seconds.
140. [ ] No solid of the world is inside the train's envelope anywhere on the line.
141. [ ] Nobody can get stuck in or on mounds, stations or bridges.

## T. Performance budgets
142. [ ] Track, mounds, works and stations: at most 260,000 vertices over all detail levels.
143. [ ] At most 65,000 vertices in any rigged mesh.
144. [ ] At most 8 bone rows (146 to 153) and 8 draw calls a view for train and gates, near.
145. [ ] Far cars are drawn as thinned figurines; nothing of the train is drawn beyond sight.
146. [ ] Game code does nothing dear when nobody is near; no allocation per frame in the hot loops of the track.

## U. Tests
147. [ ] Line continuity: position, slope, banking, curvature limit.
148. [ ] Clearance over causeways and roads; terrain and solids outside the envelope all along.
149. [ ] A full lap with five riders: no jumps, no NaN.
150. [ ] Boarding and leaving anywhere, including at speed.
151. [ ] A child standing on the track is safe; cars and ponies can cross.
152. [ ] Children can walk up every station and over mounds without sticking.
153. [ ] Triangles face outward and detail levels get cheaper.
