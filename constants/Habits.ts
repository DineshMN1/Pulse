export interface PresetHabit {
  name: string;
  icon: string;
  defaultTime: string;
  notificationMessages: string[];
}

// Tamil (Tanglish) movie dialogues and memes for notifications
export const PRESET_HABITS: PresetHabit[] = [
  {
    name: 'Workout',
    icon: 'dumbbell',
    defaultTime: '06:00',
    notificationMessages: [
      "Gym pona thaan six pack varum da",
      "Enna koduma sir ithu, workout skip ah?",
      "Mass ah build pannanum na gym poganum",
      "Body ah kalakku, lazy ah irukadha",
      "Vikram maari body venum na move pannuda",
    ],
  },
  {
    name: 'Drink Water',
    icon: 'droplet',
    defaultTime: '08:00',
    notificationMessages: [
      "Thanni kudida, dehydration avoid pannuda",
      "Water is life da, kudichu paaru",
      "Unna naan water kudikka solluren, kudida",
      "Body ku thanni venum, phone mattum pothadu",
      "Thanni illama survival illa da",
    ],
  },
  {
    name: 'Stretch',
    icon: 'activity',
    defaultTime: '09:00',
    notificationMessages: [
      "Body stretch pannuda, office la mosam aagum",
      "2 mins stretch > 2 hours back pain",
      "Flex pannuda, desk zombie aagadha",
      "Stretching is self care da",
      "Body flexible ah vechuko",
    ],
  },
  {
    name: 'Read',
    icon: 'book-open',
    defaultTime: '21:00',
    notificationMessages: [
      "Book edutha knowledge varum da",
      "Reel pakkura neram la book padida",
      "Reading habit builds character da",
      "10 pages daily, yearly 12 books",
      "Phone vittu book edu",
    ],
  },
  {
    name: 'Meditate',
    icon: 'wind',
    defaultTime: '06:30',
    notificationMessages: [
      "Mind calm pannuda, meditation try pannu",
      "5 mins silence > 5 hours overthinking",
      "Inner peace find pannuda",
      "Breathe in positivity, breathe out negativity",
      "Mental health ku meditation must da",
    ],
  },
  {
    name: 'Sleep Early',
    icon: 'moon',
    defaultTime: '22:30',
    notificationMessages: [
      "Phone vei, poi thoongu da",
      "Sleep deprivation worst torture da",
      "Rest pannuda, machine illa nee",
      "Tomorrow productive ah irukanum na thoongu",
      "Night owl lifestyle avoid pannu",
    ],
  },
  {
    name: 'No Junk Food',
    icon: 'x-circle',
    defaultTime: '12:00',
    notificationMessages: [
      "Junk food avoid pannu da, body ku nalla illa",
      "Healthy food > tasty junk",
      "Outside food reduce pannu",
      "Kitchen la saapta better da",
      "Body temple maari treat pannu",
    ],
  },
  {
    name: 'Walk',
    icon: 'footprints',
    defaultTime: '18:00',
    notificationMessages: [
      "10k steps complete panniya?",
      "Walk poiruda, sitting kills da",
      "Evening walk fresh ah feel pannuvaay",
      "Nature la walk best therapy da",
      "Legs use pannu, car mattum use pandadha",
    ],
  },
  {
    name: 'Journal',
    icon: 'edit-3',
    defaultTime: '21:30',
    notificationMessages: [
      "Innaiku enna learn panney, write pannu",
      "Thoughts ah paper la pour pannu",
      "Daily reflection important da",
      "Write down your wins and lessons",
      "Journaling clears mind da",
    ],
  },
  {
    name: 'Learn Skill',
    icon: 'code',
    defaultTime: '20:00',
    notificationMessages: [
      "New skill learn panniya today?",
      "1 hour learning daily = expert in 3 years",
      "YouTube tutorial paakura time la learn pannuda",
      "Skill upgrade pannu, market competitive da",
      "Never stop learning da",
    ],
  },
];

// Greetings based on gender - casual Indian style
export const GREETINGS = {
  male: ['Machaa', 'Da', 'Bro', 'Nanba', 'Thambi', 'Dei'],
  female: ['Di', 'Akka', 'Sis', 'Kutti', 'Dear'],
  other: ['Friend', 'Buddy', 'Hey'],
};

// Motivational quotes - mix of Tamil and English
export const DAILY_QUOTES = [
  "Kashtam temporary, success permanent",
  "Indha pona pochu, naalaiku vera chance",
  "Small steps lead to big wins",
  "Consistency beats talent",
  "Your only competition is yesterday's you",
  "Struggle is the path to strength",
  "Discipline is freedom",
  "Progress, not perfection",
  "One day or day one, you decide",
  "Comfort zone la success illa da",
  "Failures are lessons in disguise",
  "The best time to start is now",
  "Dream big, start small",
  "Excuses won't get you results",
  "Be patient with yourself",
];

// Notification permission messages
export const NOTIFICATION_ALERT = {
  title: "Stay on track!",
  message: "Enable notifications to get timely reminders for your habits. We promise no spam!",
};

export const REFLECTION_PROMPTS = [
  "What made you smile today?",
  "One thing you learned today?",
  "Grateful for what today?",
  "Any small win to celebrate?",
  "How are you feeling right now?",
];
