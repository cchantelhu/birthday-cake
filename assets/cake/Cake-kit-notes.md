# Pineapple birthday cake

Use **pineapple-birthday-cake.glb** for the assembled four-tier cake. It contains matte vanilla frosting, piped cream, a cut pineapple ring and wedges, kiwi half-moons, and blueberries.

## Separate pieces

| File | Contents |
| --- | --- |
| vanilla-cake-four-tiers.glb | The same four solid tiers with their whipped-cream decorations |
| pineapple-ring.glb | One peeled, cored pineapple ring |
| pineapple-wedge.glb | One cut pineapple wedge |
| kiwi-half-moon.glb | One seeded half slice |
| blueberry.glb | One blueberry with its blossom end |
| cream-swirl.glb | One star-tip dollop of whipped cream |
| chocolate-curl.glb | One dark chocolate ribbon curl |
| optional-candle.glb | A sage-striped candle with a separate flame mesh |

The preview shows the assembled cake with the optional candle. Each GLB includes its materials and any textures it uses. These are original assets you can edit and publish in your birthday site.

## Fit it to the birthday scene

1. Load the assembled GLB with Three.js GLTFLoader and parent it to the same group that rotates the current cake. Its origin is the center of the bottom face. In glTF coordinates the vertical axis is Y.
2. Fit the bottom tier to the existing cake footprint. The four baked mesh groups are named Tier_01 through Tier_04, from bottom to top. Their nominal radii in model units are 1.00, 0.813, 0.635, and 0.450. Their upper surfaces sit at Y = 0.300, 0.565, 0.790, and 0.980.
3. Use those heights and radii for the four bands of outside sparkles. For a soft outline, start with a radius 4% beyond the frosting on each tier. Reuse the page's sparkle animation, hand gestures, and wish frames.
4. Snap the base of the site's existing candle to CandleAnchor at the top center. Use FruitToppings for the fruit shown here in place of the old primitive fruit. Each piece can move independently. WhippedCream is separately grouped.

For a fruit-free variation, load the plain four-tier cake and place two chocolate curls next to the candle, with one extra dollop of cream.
