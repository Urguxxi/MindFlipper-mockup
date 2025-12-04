import React, { useState } from 'react';
import { EMOTION_ICONS, TAG_COLORS } from '../constants';
import { Plus, Check } from 'lucide-react';

interface SetupModalProps {
  onComplete: (emotion: string, tags: string[]) => void;
  onCancel: () => void;
  existingTags: string[]; // To remember tags added in previous sessions if we want, or just basic ones
}

// Helper to get random color for new tags
const getRandomTagColor = () => {
    const colors = Object.values(TAG_COLORS);
    return colors[Math.floor(Math.random() * colors.length)];
};

const SetupModal: React.FC<SetupModalProps> = ({ onComplete, onCancel }) => {
  const [selectedEmotion, setSelectedEmotion] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  
  // Custom Inputs
  const [customEmotion, setCustomEmotion] = useState('');
  const [isAddingEmotion, setIsAddingEmotion] = useState(false);
  const [customTag, setCustomTag] = useState('');
  const [isAddingTag, setIsAddingTag] = useState(false);

  // Lists combined with defaults
  const [availableEmotions, setAvailableEmotions] = useState(Object.keys(EMOTION_ICONS));
  const [availableTags, setAvailableTags] = useState(Object.keys(TAG_COLORS));
  
  // Store custom tag colors locally for this session
  const [customTagColors, setCustomTagColors] = useState<Record<string, string>>({});

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleAddEmotion = () => {
    if (customEmotion.trim()) {
        const name = customEmotion.trim();
        // Since we don't have an icon, we use the first letter or a default smiley
        EMOTION_ICONS[name] = '😶'; 
        setAvailableEmotions([...availableEmotions, name]);
        setSelectedEmotion(name);
        setCustomEmotion('');
        setIsAddingEmotion(false);
    }
  };

  const handleAddTag = () => {
    if (customTag.trim()) {
        const name = customTag.trim();
        setAvailableTags([...availableTags, name]);
        setCustomTagColors(prev => ({ ...prev, [name]: getRandomTagColor() }));
        toggleTag(name);
        setCustomTag('');
        setIsAddingTag(false);
    }
  };

  const handleStart = () => {
    if (selectedEmotion) {
      onComplete(selectedEmotion, selectedTags);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-lg transform transition-all scale-100 max-h-[90vh] overflow-y-auto">
        <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center font-sans">How are you feeling today?</h2>
        
        {/* Emotions */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          {availableEmotions.map((emotion) => (
            <button
              key={emotion}
              onClick={() => setSelectedEmotion(emotion)}
              className={`flex flex-col items-center justify-center p-3 rounded-xl transition-all ${
                selectedEmotion === emotion 
                  ? 'bg-indigo-100 ring-2 ring-indigo-500 scale-105 shadow-md' 
                  : 'bg-gray-50 hover:bg-gray-100 border border-gray-100'
              }`}
            >
              <span className="text-3xl mb-1">{EMOTION_ICONS[emotion] || '😶'}</span>
              <span className="text-[10px] font-bold text-gray-600 uppercase tracking-wide truncate w-full text-center">{emotion}</span>
            </button>
          ))}
          
          {/* Add Emotion Button */}
          {isAddingEmotion ? (
              <div className="col-span-1 flex flex-col items-center justify-center p-1 rounded-xl bg-gray-50 border border-dashed border-gray-300">
                  <input 
                    autoFocus
                    className="w-full text-xs p-1 mb-1 border rounded"
                    placeholder="Emotion..."
                    value={customEmotion}
                    onChange={e => setCustomEmotion(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && handleAddEmotion()}
                  />
                  <button onClick={handleAddEmotion} className="p-1 bg-green-500 text-white rounded-full"><Check size={12}/></button>
              </div>
          ) : (
            <button 
                onClick={() => setIsAddingEmotion(true)}
                className="flex flex-col items-center justify-center p-3 rounded-xl border-2 border-dashed border-gray-200 text-gray-400 hover:border-indigo-400 hover:text-indigo-500 transition-colors"
            >
                <Plus size={24} />
                <span className="text-[10px] font-medium">Custom</span>
            </button>
          )}
        </div>

        <h3 className="text-lg font-semibold text-gray-700 mb-4 font-sans">What's on your mind?</h3>
        
        {/* Tags */}
        <div className="flex flex-wrap gap-2 mb-8">
          {availableTags.map((tag) => {
             const colorClass = TAG_COLORS[tag] || customTagColors[tag] || 'bg-gray-200 text-gray-800 border-gray-300';
             return (
                <button
                key={tag}
                onClick={() => toggleTag(tag)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
                    selectedTags.includes(tag)
                    ? colorClass + ' ring-2 ring-offset-1 ring-current shadow-sm scale-105'
                    : 'bg-gray-100 text-gray-500 hover:bg-gray-200 border border-transparent'
                }`}
                >
                {tag}
                </button>
            )
          })}
           {/* Add Tag Button */}
           {isAddingTag ? (
               <div className="flex items-center gap-1">
                   <input 
                        autoFocus
                        className="w-24 text-sm px-2 py-1 border rounded-full focus:outline-none focus:ring-2 focus:ring-indigo-300"
                        placeholder="New tag..."
                        value={customTag}
                        onChange={e => setCustomTag(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleAddTag()}
                   />
                   <button onClick={handleAddTag} className="p-1 bg-indigo-500 text-white rounded-full"><Check size={14}/></button>
               </div>
           ) : (
               <button 
                onClick={() => setIsAddingTag(true)}
                className="px-3 py-1.5 rounded-full text-sm font-medium bg-white border border-dashed border-gray-300 text-gray-400 hover:text-indigo-500 hover:border-indigo-400 flex items-center gap-1"
               >
                 <Plus size={14} /> Add
               </button>
           )}
        </div>

        <div className="flex gap-4">
          <button onClick={onCancel} className="flex-1 py-3 text-gray-500 hover:text-gray-700 font-medium hover:bg-gray-50 rounded-xl transition-colors">
            Cancel
          </button>
          <button
            onClick={handleStart}
            disabled={!selectedEmotion}
            className={`flex-1 py-3 rounded-xl font-bold text-white transition-all shadow-lg ${
              selectedEmotion 
                ? 'bg-indigo-600 hover:bg-indigo-700 hover:shadow-indigo-500/30' 
                : 'bg-gray-300 cursor-not-allowed shadow-none'
            }`}
          >
            Start Writing
          </button>
        </div>
      </div>
    </div>
  );
};

export default SetupModal;