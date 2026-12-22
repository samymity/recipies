import { newId } from './store';
import type { Recipe } from './types';

type Sample = [name: string, servings: number, ingredients: [string, number | null, string][], steps: string[]];

const SAMPLES: Sample[] = [
  [
    'Tamarind rice',
    4,
    [['Rice', 2, 'cup'], ['Tamarind', 40, 'g'], ['Peanuts', 50, 'g'], ['Chana dal', 1, 'tbsp'], ['Mustard seeds', 1, 'tsp'], ['Dried red chillies', 4, ''], ['Curry leaves', 1, 'bunch'], ['Turmeric powder', 0.5, 'tsp'], ['Jaggery', 1, 'tbsp'], ['Oil', 3, 'tbsp'], ['Salt', null, '']],
    [
      'Soak the tamarind in 1 cup of hot water for 15 minutes. Squeeze and strain it.',
      'Cook the rice so the grains stay separate. Spread it on a plate to cool.',
      'Heat the oil. Fry the mustard seeds, chana dal, peanuts and red chillies until golden, then add the curry leaves.',
      'Add the tamarind water, turmeric, jaggery and salt. Simmer until thick and the oil separates.',
      'Mix the paste into the cooled rice. Rest for 10 minutes before serving.',
    ],
  ],
  [
    'Vegetable poha',
    2,
    [['Poha', 2, 'cup'], ['Onions', 1, ''], ['Potatoes', 1, ''], ['Peas', 50, 'g'], ['Green chillies', 2, ''], ['Mustard seeds', 1, 'tsp'], ['Curry leaves', 0.5, 'bunch'], ['Turmeric powder', 0.5, 'tsp'], ['Lemon', 0.5, ''], ['Oil', 2, 'tbsp'], ['Salt', null, '']],
    [
      'Rinse the poha in a sieve until soft. Leave it to drain.',
      'Heat the oil. Add the mustard seeds, curry leaves and chopped green chillies.',
      'Add the chopped onion and small potato cubes. Cover and cook until the potato is soft.',
      'Add the peas, turmeric and salt. Cook for 2 minutes.',
      'Fold in the poha, cover and steam for 2 minutes. Finish with lemon juice.',
    ],
  ],
  [
    'Dal tadka',
    4,
    [['Toor dal', 200, 'g'], ['Tomatoes', 2, ''], ['Onions', 1, ''], ['Garlic', 5, 'clove'], ['Ginger', 1, 'inch'], ['Green chillies', 1, ''], ['Cumin seeds', 1, 'tsp'], ['Turmeric powder', 0.5, 'tsp'], ['Red chilli powder', 0.5, 'tsp'], ['Ghee', 2, 'tbsp'], ['Coriander', 0.5, 'bunch'], ['Salt', null, '']],
    [
      'Wash the dal. Pressure cook it with turmeric, salt and 3 cups of water until soft, then mash lightly.',
      'Heat the ghee. Add the cumin seeds, then the chopped garlic, ginger and green chilli.',
      'Add the chopped onion and cook until golden. Add the tomatoes and cook until soft.',
      'Stir in the red chilli powder, then pour in the dal. Simmer for 5 minutes.',
      'Top with chopped coriander.',
    ],
  ],
];

export const sampleRecipes = (): Recipe[] =>
  SAMPLES.map(([name, servings, ingredients, steps]) => ({
    id: newId(),
    name,
    servings,
    ingredients: ingredients.map(([n, qty, unit]) => ({ id: newId(), name: n, qty, unit })),
    steps,
    photoId: null,
    createdAt: Date.now(),
  }));
