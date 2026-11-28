/**
 * Cucina — Dish Data & Persistence Layer
 *
 * Client-side localStorage adapter so every dish you cook persists immediately
 * with zero login. Structured cleanly to swap in Supabase/Firebase/Cloudinary later.
 */

const USER_DISHES_KEY = 'astro_wok_user_dishes_v1';
const HIDDEN_STARTERS_KEY = 'astro_wok_hidden_starters_v1';

export const STARTER_DISHES = [
  {
    id: 'neon-oxtail-ramen',
    name: 'Oxtail Ramen',
    subtitle: 'Slow-braised oxtail broth, soy egg, chili oil',
    image: './assets/photo-ramen.jpg',
    credit: 'Photo: Guilhem Vellut, CC BY 2.0',
    accent: '#ffb85c',
    vibe: 'Deep Soul · After-Hours',
    prepTime: '35 min active · 3.5 hr braise',
    servings: 4,
    heatLevel: 4,
    tags: ['Oxtail', 'Ramen', 'Umami', 'Wok Char'],
    flavorProfile: { heat: 82, umami: 98, crunch: 54, soul: 100 },
    chefNote:
      'Char the scallions dry in a ripping-hot wok before building the tare — that smoky wok-hei cuts right through the collagen-rich oxtail broth.',
    ingredients: [
      '2.5 lbs meaty oxtail, patted bone-dry & seasoned generously',
      '2 tbsp toasted sesame oil + 2 tbsp Sichuan-scotch bonnet chili oil',
      '1 whole head garlic (halved crosswise) + 3-inch knob ginger, sliced',
      '3 star anise pods, 1 cinnamon stick, 6 whole allspice berries, 2 sprigs fresh thyme',
      '1/3 cup dark soy sauce + 2 tbsp shoyu + 2 tbsp Shaoxing wine + 1 tbsp brown sugar',
      '8 cups rich beef or dashi-beef stock',
      '4 portions fresh wavy ramen noodles',
      '4 jammy 6.5-minute soy-marinated soft-boiled eggs',
      '6 thick scallions (white + green separated), toasted nori sheets, crispy shallots & bamboo shoots'
    ],
    steps: [
      {
        title: 'Wok-Blister the Oxtail & Aromatics',
        instruction:
          'Crank your wok or heavy Dutch oven until wisps of smoke appear. Sear oxtail pieces in batches until deeply mahogany on every edge, then toss in halved garlic, ginger coins, and scallion whites until blistered and fragrant.',
        heat: 5,
        heatLabel: 'Full flame',
        timerSeconds: 480,
        vibe: 'High-heat Maillard crust',
        tip: 'Do not crowd the wok — steam kills crust. Give each piece breathing room.'
      },
      {
        title: 'Spice Bloom & Midnight Braise',
        instruction:
          'Deglaze with Shaoxing wine, then bloom star anise, allspice, thyme, dark soy, and brown sugar for 45 seconds. Pour in stock to submerge, drop to a lazy bubble, cover, and braise until oxtail meat trembles off the bone.',
        heat: 2,
        heatLabel: 'Low',
        timerSeconds: 1200,
        vibe: 'Slow collagen magic (full braise ~3 hrs)',
        tip: 'Skim the top once after 30 minutes, then leave a thin sheen of rich golden fat for silkiness.'
      },
      {
        title: 'Jammy Ajitama Egg Drop',
        instruction:
          'Lower cold eggs gently into briskly boiling water for exactly 6 minutes 30 seconds, then shock immediately in an ice bath. Peel and bathe in a quick mix of shoyu, mirin, and splash of water.',
        heat: 4,
        heatLabel: 'High',
        timerSeconds: 390,
        vibe: 'Precision custard yolk',
        tip: 'Tap a tiny pinhole in the wide end of the shell before boiling for effortless peeling.'
      },
      {
        title: 'Char Scallions & Flash-Boil Noodles',
        instruction:
          'Dry-char thick scallion stalks in the smoking wok until tiger-striped with black blisters. Meanwhile drop fresh wavy ramen noodles into salted boiling water for 90 seconds so they stay springy.',
        heat: 5,
        heatLabel: 'Full flame',
        timerSeconds: 90,
        vibe: 'Springy bite + smoky char',
        tip: 'Warm your ramen bowls with a splash of hot noodle water first so the broth stays piping hot.'
      },
      {
        title: 'Assemble & Swirl the Chili Oil',
        instruction:
          'Ladle the glossy oxtail broth over the noodles, crown with tender braised oxtail chunks, charred scallions, halved jammy egg, crispy shallots, bamboo shoots, and tucked nori. Finish with a glowing ribbon of chili oil.',
        heat: 1,
        heatLabel: 'Off heat',
        timerSeconds: 0,
        vibe: 'Serve immediately under the stars',
        tip: 'Give one final crack of black pepper and sesame seeds right at the counter.'
      }
    ],
    isStarter: true
  },
  {
    id: 'honey-jerk-salmon',
    name: 'Honey-Jerk Glazed Salmon',
    subtitle: 'Mango-habanero glaze, sweet plantain, coconut rice',
    image: './assets/photo-salmon.jpg',
    credit: 'Photo: HarshLight, CC BY 2.0',
    accent: '#ff9642',
    vibe: 'Island Hearth Heat',
    prepTime: '30 min total',
    servings: 2,
    heatLevel: 3,
    tags: ['Salmon', 'Jerk Glaze', 'Plantains', 'Coconut Rice'],
    flavorProfile: { heat: 72, umami: 84, crunch: 76, soul: 96 },
    chefNote:
      'Use plantains that are yellow with heavy black leopard spots — that is peak caramel sugar content for crispy-edged sweet maduros.',
    ingredients: [
      '2 thick center-cut salmon fillets (skin-on, patted dry)',
      '2 tbsp Caribbean jerk marinade + 1 tsp smoked paprika + 1/2 tsp allspice',
      '3 tbsp wildflower honey + 2 tbsp fresh mango nectar + zest & juice of 1 lime',
      '2 very ripe sweet plantains (black-spotted yellow), sliced on a steep diagonal',
      '1 cup jasmine rice, rinsed until clear',
      '1 cup full-fat coconut milk + 3/4 cup water + pinch salt + 1 smashed garlic clove + fresh thyme',
      'Fresh cilantro, sliced scallions, microgreens & extra charred lime wedges'
    ],
    steps: [
      {
        title: 'Steam the Herbed Coconut Jasmine Rice',
        instruction:
          'Combine rinsed jasmine rice, coconut milk, water, salt, smashed garlic, and a sprig of thyme. Bring to a quick simmer, cover tightly, drop to lowest heat for 14 minutes, then let rest off-heat 5 minutes before fluffing with herbs.',
        heat: 2,
        heatLabel: 'Low',
        timerSeconds: 840,
        vibe: 'Fluffy, fragrant foundation',
        tip: 'Resist peeking under the lid — trapped steam gives every grain that velvety coconut coat.'
      },
      {
        title: 'Whisk the Honey-Mango Jerk Lacquer',
        instruction:
          'Warm wildflower honey, jerk marinade, mango nectar, fresh lime zest, and lime juice in a small saucepan until glossy and syrupy. Brush half onto the salmon flesh while reserving clean glaze for finishing.',
        heat: 3,
        heatLabel: 'Medium',
        timerSeconds: 180,
        vibe: 'Sweet-heat alchemy',
        tip: 'Keep finishing glaze separate from raw-fish brushes for clean, shiny lacquering.'
      },
      {
        title: 'Caramelize the Sweet Plantains',
        instruction:
          'Heat neutral oil in a wide skillet over medium heat. Lay diagonal plantain slices in a single layer and fry until deep amber-gold with crispy caramelized rims, flipping once, then drain with a tiny pinch of flaky sea salt.',
        heat: 3,
        heatLabel: 'Medium',
        timerSeconds: 300,
        vibe: 'Crispy edges, custardy center',
        tip: 'Too hot burns the sugar before the middle turns jammy — aim for a steady gentle sizzle.'
      },
      {
        title: 'Hard-Sear & Torch-Glaze the Salmon',
        instruction:
          'Sear salmon skin-side down in a hot cast-iron pan for 4 minutes until crackling crisp. Flip for 90 seconds, spoon the reserved honey-jerk lacquer over the top until bubbling and lightly charred at the edges.',
        heat: 4,
        heatLabel: 'High',
        timerSeconds: 330,
        vibe: 'Glass-skin crunch + sticky glaze',
        tip: 'Press gently on the fillet with a fish spatula for the first 30 seconds so the skin stays flat.'
      },
      {
        title: 'Plate with Charred Lime & Herbs',
        instruction:
          'Mound the herbed coconut rice beside the shingled sweet plantains, set the glistening salmon center stage, drizzle pan glaze over top, and finish with fresh lime wedges and herbs.',
        heat: 1,
        heatLabel: 'Off heat',
        timerSeconds: 0,
        vibe: 'Bright citrus pop',
        tip: 'Squeeze lime right before the first bite to wake up the honey-habanero spice.'
      }
    ],
    isStarter: true
  },
  {
    id: 'astro-wings-mac',
    name: 'Honey-Hot Wings',
    subtitle: 'Double-fried, garlic glaze, cast-iron mac on the side',
    image: './assets/photo-wings.jpg',
    credit: 'Photo: Choo Yut Shing, CC BY 2.0',
    accent: '#f0c27b',
    vibe: 'Late-Night Comfort',
    prepTime: '45 min total',
    servings: 3,
    heatLevel: 4,
    tags: ['Crispy Wings', 'Cast-Iron Mac', 'Honey Hot', 'Comfort'],
    flavorProfile: { heat: 78, umami: 92, crunch: 99, soul: 100 },
    chefNote:
      'The secret to shatter-crisp wings that stay crunchy under sticky sauce is a 50/50 potato starch & flour dredge plus a quick double-fry.',
    ingredients: [
      '2 lbs party chicken wings (flats & drumettes), patted bone-dry',
      '1/2 cup potato starch + 1/2 cup flour + 1 tsp baking powder + garlic powder & smoked paprika',
      '1/3 cup hot honey + 3 tbsp gochujang-chili butter + 4 minced garlic cloves + splash rice vinegar',
      '3 tbsp toasted crushed peanuts + chili flakes + fresh lime wedges',
      '8 oz cavatappi or elbow pasta, cooked 1 minute shy of al dente',
      '2 cups sharp aged cheddar + 1 cup smoked gouda + 1/2 cup gruyere + 1/2 cup mozzarella (hand-grated)',
      '2 tbsp butter, 2 tbsp flour, 2 cups warm whole milk, 1/2 cup heavy cream, 1 tsp Dijon, pinch nutmeg & chives'
    ],
    steps: [
      {
        title: 'Build the Velvet 4-Cheese Mornay',
        instruction:
          'Melt butter in a cast-iron skillet, whisk in flour for 90 seconds, then slowly stream in warm milk and cream until silky. Off the heat, stir in Dijon, nutmeg, and 3/4 of your hand-grated cheeses until molten.',
        heat: 3,
        heatLabel: 'Medium',
        timerSeconds: 360,
        vibe: 'Zero-grain liquid gold',
        tip: 'Always grate cheese from blocks — pre-shredded bags contain starch that stops ultra-smooth cheese pulls.'
      },
      {
        title: 'Broil the Cast-Iron Mac Crust',
        instruction:
          'Fold par-cooked pasta into the cheese sauce right in the mini cast-iron skillet, blanket with the remaining cheddar & mozzarella, and bake at 400°F until bubbling furiously with blistered golden peaks.',
        heat: 4,
        heatLabel: 'High',
        timerSeconds: 900,
        vibe: 'Bubbling lava cheese pull',
        tip: 'Hit the broiler for the last 90 seconds to get those caramelized tiger spots.'
      },
      {
        title: 'First Fry — Cook Through',
        instruction:
          'Toss seasoned wings in the potato starch-flour mix so every crevice is dusted. Fry at 350°F for 8 minutes until pale gold and cooked through, then rest on a wire rack for 3 minutes.',
        heat: 4,
        heatLabel: 'High',
        timerSeconds: 480,
        vibe: 'Moisture-evaporating base',
        tip: 'Resting between fries lets internal steam escape so the second fry shatters like glass.'
      },
      {
        title: 'Second Fry & Wok-Toss in Honey-Hot Garlic',
        instruction:
          'Bump oil to 385°F and flash-fry wings for 2 minutes until audibly crisp. Toss immediately in a warm wok with melted garlic honey-hot glaze, crushed roasted peanuts, and chili flakes.',
        heat: 5,
        heatLabel: 'Full flame',
        timerSeconds: 120,
        vibe: 'Shatter crunch + sticky fire',
        tip: 'Toss for only 10 seconds in the wok so the glaze clings thinly without softening the crust.'
      },
      {
        title: 'Drop the Skillet & Stack the Wings',
        instruction:
          'Shower the bubbling cast-iron mac with snipped chives, pile the glistening honey-hot wings onto a dark slate platter with extra dipping chili sauce and fresh lime wedges.',
        heat: 1,
        heatLabel: 'Off heat',
        timerSeconds: 0,
        vibe: 'Grab chopsticks & a spoon',
        tip: 'Warning: cast-iron handle is molten — wrap with a kitchen towel before serving.'
      }
    ],
    isStarter: true
  }
];

function loadHiddenStarters() {
  try {
    const raw = localStorage.getItem(HIDDEN_STARTERS_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

export const DishStore = {
  loadUserDishes() {
    try {
      const raw = localStorage.getItem(USER_DISHES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      console.warn('Could not read user dishes from localStorage:', err);
      return [];
    }
  },

  loadAll() {
    const hidden = loadHiddenStarters();
    const starters = STARTER_DISHES.filter((d) => !hidden.has(d.id));
    // Show user's own cooked dishes FIRST on the counter!
    return [...this.loadUserDishes(), ...starters];
  },

  saveUserDish(dish) {
    const existing = this.loadUserDishes();
    const record = {
      ...dish,
      id: dish.id || `my-dish-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      isStarter: false,
      createdAt: new Date().toISOString()
    };
    const next = [record, ...existing];
    localStorage.setItem(USER_DISHES_KEY, JSON.stringify(next));
    return record;
  },

  removeDish(dishId) {
    const isStarter = STARTER_DISHES.some((d) => d.id === dishId);
    if (isStarter) {
      const hidden = loadHiddenStarters();
      hidden.add(dishId);
      localStorage.setItem(HIDDEN_STARTERS_KEY, JSON.stringify([...hidden]));
      return;
    }
    const existing = this.loadUserDishes();
    const next = existing.filter((d) => d.id !== dishId);
    localStorage.setItem(USER_DISHES_KEY, JSON.stringify(next));
  },

  restoreStarterDishes() {
    localStorage.removeItem(HIDDEN_STARTERS_KEY);
  }
};
