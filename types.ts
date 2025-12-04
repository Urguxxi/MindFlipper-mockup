export enum Emotion {
  HAPPY = 'Happy',
  SAD = 'Sad',
  ANXIOUS = 'Anxious',
  ANGRY = 'Angry',
  NEUTRAL = 'Neutral',
  TIRED = 'Tired',
  EXCITED = 'Excited',
  GRATEFUL = 'Grateful'
}

export enum TagCategory {
  WORK = 'Work',
  FAMILY = 'Family',
  RELATIONSHIP = 'Relationship',
  FRIENDSHIP = 'Friendship',
  MOOD_SWING = 'Mood Swing',
  TRAVEL = 'Travel',
  HEALTH = 'Health',
  OTHER = 'Other'
}

export interface Sticker {
  id: string;
  url: string; // Emoji or Image URL
  x: number;
  y: number;
}

export interface FlipSegment {
  original: string;
  replacement: string;
  isFlipped: boolean; // if true, show replacement. if false, show original cross-out logic
  status: 'pending' | 'accepted' | 'dismissed';
}

export interface JournalEntry {
  id: string;
  date: string; // ISO string
  emotion: string; // Changed from Emotion enum to string to allow custom
  tags: string[]; // Changed from TagCategory enum to string to allow custom
  content: string; // The raw text
  stickers: Sticker[];
  flippedContent?: FlipSegment[]; // The structured response from AI
  aiChatHistory?: { role: 'user' | 'model'; text: string }[];
}

export interface StickyNoteData {
  id: string;
  text: string;
  color: string;
  x: number;
  y: number;
}

export interface Theme {
  id: string;
  name: string;
  bgClass: string; // Background of the whole window
  bookBgClass: string; // Background of the paper
  textClass: string;
  accentClass: string; // Buttons, highlights
  fontClass: string;
  borderClass: string;
  buttonGlowColor?: string;
}