import { Theme, Emotion, TagCategory } from './types';

export const THEMES: Theme[] = [
  { id: 'minimalist-light', name: 'Minimalist Light', bgClass: 'bg-gray-100', bookBgClass: 'bg-white', textClass: 'text-gray-900', accentClass: 'bg-gray-800 text-white', fontClass: 'font-sans', borderClass: 'border-gray-300' },
  { id: 'dark-mode', name: 'Deep Space', bgClass: 'bg-slate-950', bookBgClass: 'bg-slate-900', textClass: 'text-slate-200', accentClass: 'bg-indigo-600 text-white', fontClass: 'font-sans', borderClass: 'border-slate-700' },
  { id: 'warm-paper', name: 'Warm Paper', bgClass: 'bg-stone-200', bookBgClass: 'bg-[#fdfbf7]', textClass: 'text-stone-900', accentClass: 'bg-orange-600 text-white', fontClass: 'font-hand', borderClass: 'border-stone-400' },
  { id: 'forest', name: 'Misty Forest', bgClass: 'bg-emerald-950', bookBgClass: 'bg-emerald-50', textClass: 'text-emerald-950', accentClass: 'bg-emerald-800 text-white', fontClass: 'font-serif', borderClass: 'border-emerald-300' },
  { id: 'lavender', name: 'Soft Lavender', bgClass: 'bg-purple-100', bookBgClass: 'bg-white', textClass: 'text-purple-950', accentClass: 'bg-purple-600 text-white', fontClass: 'font-sans', borderClass: 'border-purple-300' },
  { id: 'rose', name: 'Dusty Rose', bgClass: 'bg-rose-100', bookBgClass: 'bg-rose-50', textClass: 'text-rose-950', accentClass: 'bg-rose-500 text-white', fontClass: 'font-hand', borderClass: 'border-rose-300' },
  { id: 'pixel', name: 'Retro Pixel', bgClass: 'bg-zinc-900', bookBgClass: 'bg-zinc-800', textClass: 'text-green-400', accentClass: 'bg-green-600 text-black', fontClass: 'font-pixel', borderClass: 'border-green-600' },
  { id: 'cartoon', name: 'Toon World', bgClass: 'bg-yellow-300', bookBgClass: 'bg-white border-4 border-black', textClass: 'text-black', accentClass: 'bg-blue-500 text-white border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]', fontClass: 'font-cartoon', borderClass: 'border-black' },
];

export const EMOTION_ICONS: Record<string, string> = {
  [Emotion.HAPPY]: '😊',
  [Emotion.SAD]: '😢',
  [Emotion.ANXIOUS]: '😰',
  [Emotion.ANGRY]: '😡',
  [Emotion.NEUTRAL]: '😐',
  [Emotion.TIRED]: '😴',
  [Emotion.EXCITED]: '🤩',
  [Emotion.GRATEFUL]: '🙏',
};

// Colors now include a text contrast class
export const TAG_COLORS: Record<string, string> = {
  [TagCategory.WORK]: 'bg-blue-200 text-blue-900 border border-blue-300',
  [TagCategory.FAMILY]: 'bg-green-200 text-green-900 border border-green-300',
  [TagCategory.RELATIONSHIP]: 'bg-pink-200 text-pink-900 border border-pink-300',
  [TagCategory.FRIENDSHIP]: 'bg-yellow-200 text-yellow-900 border border-yellow-300',
  [TagCategory.MOOD_SWING]: 'bg-purple-200 text-purple-900 border border-purple-300',
  [TagCategory.TRAVEL]: 'bg-teal-200 text-teal-900 border border-teal-300',
  [TagCategory.HEALTH]: 'bg-red-200 text-red-900 border border-red-300',
  [TagCategory.OTHER]: 'bg-gray-200 text-gray-900 border border-gray-300',
};

export const STICKER_ASSETS = [
  '🌟', '❤️', '🔥', '🌈', '🍀', '🌸', '🌻', '☕', '📚', '🎵', '🧘', '🚲', '🍕', '🐱', '🐶', '💡', '👻', '💀', '👾', '🎮'
];

export const STICKY_COLORS = [
  'bg-yellow-100',
  'bg-blue-100',
  'bg-green-100',
  'bg-pink-100',
  'bg-purple-100',
  'bg-orange-100'
];