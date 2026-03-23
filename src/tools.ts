import { Type } from '@google/genai';

export const golfTools = [
  {
    functionDeclarations: [
      {
        name: 'getLocation',
        description: 'Get the user\'s current GPS location (latitude and longitude).',
        parameters: {
          type: Type.OBJECT,
          properties: {},
        },
      },
      {
        name: 'getWeather',
        description: 'Get the current weather for a specific location.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            lat: { type: Type.NUMBER, description: 'Latitude' },
            lng: { type: Type.NUMBER, description: 'Longitude' },
          },
          required: ['lat', 'lng'],
        },
      },
      {
        name: 'getNearbyGolfCourses',
        description: 'Find golf courses near a specific location.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            lat: { type: Type.NUMBER, description: 'Latitude' },
            lng: { type: Type.NUMBER, description: 'Longitude' },
          },
          required: ['lat', 'lng'],
        },
      },
      {
        name: 'getClubDistances',
        description: 'Get the user\'s personalized club distances from their profile.',
        parameters: {
          type: Type.OBJECT,
          properties: {},
        },
      },
      {
        name: 'generateHoleImage',
        description: 'Generate and display an image of the golf hole based on a description.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            description: { type: Type.STRING, description: 'Description of the hole, e.g., "A 150-yard par 3 over water with a bunker on the left."' },
          },
          required: ['description'],
        },
      },
      {
        name: 'getSimulatorRoutines',
        description: 'Get golf simulator training routines based on a focus area.',
        parameters: {
          type: Type.OBJECT,
          properties: {
            focusArea: { 
              type: Type.STRING, 
              description: 'The area to focus on, e.g., "swing speed", "variation training", "iron play", "driving".' 
            },
          },
          required: ['focusArea'],
        },
      }
    ]
  }
];

export const mockClubDistances = {
  Driver: '250 yards',
  '3 Wood': '220 yards',
  '5 Wood': '205 yards',
  '4 Iron': '190 yards',
  '5 Iron': '180 yards',
  '6 Iron': '170 yards',
  '7 Iron': '160 yards',
  '8 Iron': '150 yards',
  '9 Iron': '140 yards',
  'Pitching Wedge': '125 yards',
  'Gap Wedge': '110 yards',
  'Sand Wedge': '95 yards',
  'Lob Wedge': '80 yards',
};

export const mockSimulatorRoutines = {
  'swing speed': [
    'Warm up: 10 minutes of dynamic stretching.',
    'Speed sticks: 3 sets of 5 swings (light, medium, heavy) at max effort.',
    'Driver: 10 balls focusing on maximum clubhead speed, ignoring direction.',
    'Cool down: 5 minutes of light wedge shots.'
  ],
  'variation training': [
    'Hit 5 balls with a high draw.',
    'Hit 5 balls with a low fade.',
    'Hit 5 balls with a high fade.',
    'Hit 5 balls with a low draw.',
    'Play a simulated 9 holes, alternating shot shapes on every tee box.'
  ],
  'iron play': [
    'Target practice: Hit 10 balls to a 150-yard pin.',
    'Distance control: Hit 5 balls at 140, 150, and 160 yards with the same club (e.g., 7 iron).',
    'Trajectory control: Hit 5 high, 5 medium, and 5 low shots with an 8 iron.'
  ],
  'driving': [
    'Fairway finder: Hit 10 drives focusing on keeping it within a 30-yard wide fairway.',
    'Max distance: Hit 10 drives focusing on carry distance.',
    'Shape practice: Hit 5 draws and 5 fades.'
  ]
};
