import React, { useState, useEffect, useRef } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { 
  Book, 
  Settings, 
  Plus, 
  Save, 
  LogOut, 
  Wand2, 
  History, 
  X, 
  Check, 
  MessageCircle,
  Sticker as StickerIcon,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

import { Theme, JournalEntry, Sticker, StickyNoteData } from './types';
import { THEMES, STICKER_ASSETS, STICKY_COLORS, EMOTION_ICONS, TAG_COLORS } from './constants';
import { flipThoughts, chatWithPsy } from './services/geminiService';
import SetupModal from './components/SetupModal';
import { StickyNotesBoard } from './components/StickyNotes';

// --- Helper: Draggable Sticker on Page ---
const DraggableSticker: React.FC<{ 
    sticker: Sticker; 
    onUpdate: (s: Sticker) => void;
    readOnly?: boolean; 
}> = ({ sticker, onUpdate, readOnly }) => {
    const [isDragging, setIsDragging] = useState(false);
    const stickerRef = useRef<HTMLDivElement>(null);
    const offsetRef = useRef({ x: 0, y: 0 });

    const handleMouseDown = (e: React.MouseEvent) => {
        if (readOnly) return;
        e.preventDefault();
        e.stopPropagation(); // Prevent messing with text area focus sometimes
        setIsDragging(true);
        // Calculate offset relative to the sticker itself
        offsetRef.current = {
            x: e.nativeEvent.offsetX,
            y: e.nativeEvent.offsetY
        };
    };

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!isDragging || !stickerRef.current) return;
            const parent = stickerRef.current.offsetParent as HTMLElement;
            if (!parent) return;

            const parentRect = parent.getBoundingClientRect();
            // Calculate new position relative to parent
            let newX = e.clientX - parentRect.left - offsetRef.current.x;
            let newY = e.clientY - parentRect.top - offsetRef.current.y;

            onUpdate({ ...sticker, x: newX, y: newY });
        };

        const handleMouseUp = () => setIsDragging(false);

        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }
        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, sticker, onUpdate]);

    return (
        <div
            ref={stickerRef}
            onMouseDown={handleMouseDown}
            className={`absolute text-5xl select-none ${readOnly ? 'cursor-default' : 'cursor-grab active:cursor-grabbing hover:scale-110'} transition-transform z-20`}
            style={{ left: sticker.x, top: sticker.y }}
        >
            {sticker.url}
        </div>
    );
};


// --- Bookmarks Component ---
const Bookmarks: React.FC<{ 
  total: number; 
  current: number; 
  onSelect: (index: number) => void;
  theme: Theme;
}> = ({ total, current, onSelect, theme }) => {
  return (
    <>
      {/* Left Bookmarks (Previous) */}
      <div className="absolute top-8 -left-5 h-[80%] flex flex-col gap-2 z-0 perspective-500">
        {Array.from({ length: current }).map((_, i) => (
          <button
            key={`prev-${i}`}
            onClick={() => onSelect(i)}
            className={`w-10 h-8 ${i % 2 === 0 ? 'bg-rose-400' : 'bg-sky-400'} rounded-l-md shadow-md hover:w-12 transition-all cursor-pointer transform origin-right -rotate-y-12 border-r border-black/10 flex items-center justify-center text-[10px] text-white font-bold`}
            style={{ marginTop: `${i * 3}px` }} 
          >
              {i + 1}
          </button>
        ))}
      </div>
      {/* Right Bookmarks (Next) */}
      <div className="absolute top-8 -right-5 h-[80%] flex flex-col gap-2 z-0 items-end perspective-500">
        {Array.from({ length: total - 1 - current }).map((_, i) => {
            const realIndex = current + 1 + i;
            return (
              <button
                key={`next-${i}`}
                onClick={() => onSelect(realIndex)}
                className={`w-10 h-8 ${i % 2 === 0 ? 'bg-emerald-400' : 'bg-amber-400'} rounded-r-md shadow-md hover:w-12 transition-all cursor-pointer transform origin-left rotate-y-12 border-l border-black/10 flex items-center justify-center text-[10px] text-white font-bold`}
                style={{ marginTop: `${i * 3}px` }} 
              >
                  {realIndex + 1}
              </button>
            )
        })}
      </div>
    </>
  );
};

// --- Main App Component ---

const App: React.FC = () => {
  // State
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [currentJournalId, setCurrentJournalId] = useState<string | null>(null);
  const [currentTheme, setCurrentTheme] = useState<Theme>(THEMES[0]);
  const [isSetupMode, setIsSetupMode] = useState(false);
  const [stickyNotes, setStickyNotes] = useState<StickyNoteData[]>([]);
  const [isFlipping, setIsFlipping] = useState(false);
  const [chatInput, setChatInput] = useState("");
  const [isChatting, setIsChatting] = useState(false);
  const [showThemePicker, setShowThemePicker] = useState(false);
  const [showHistoryFilter, setShowHistoryFilter] = useState(false);
  const [showStickerPicker, setShowStickerPicker] = useState(false);
  
  // Animation State
  const [isPageTurning, setIsPageTurning] = useState(false);
  const [displayJournalId, setDisplayJournalId] = useState<string | null>(null);

  // References
  const editorRef = useRef<HTMLTextAreaElement>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Derived State
  const currentJournalIndex = journals.findIndex(j => j.id === displayJournalId);
  const displayJournal = displayJournalId ? journals.find(j => j.id === displayJournalId) : null;

  // Load Data
  useEffect(() => {
    const savedJournals = localStorage.getItem('mindflipper_journals');
    const savedNotes = localStorage.getItem('mindflipper_notes');
    const savedTheme = localStorage.getItem('mindflipper_theme');

    if (savedJournals) {
        const parsed = JSON.parse(savedJournals);
        setJournals(parsed);
        if (parsed.length > 0) {
            // Optional: Don't auto open last journal to let user see dashboard? 
            // Let's leave it null to show dashboard.
        }
    }
    if (savedNotes) setStickyNotes(JSON.parse(savedNotes));
    if (savedTheme) {
        const t = THEMES.find(th => th.id === savedTheme);
        if (t) setCurrentTheme(t);
    }
  }, []);

  // Save Data
  useEffect(() => {
    localStorage.setItem('mindflipper_journals', JSON.stringify(journals));
  }, [journals]);

  useEffect(() => {
    localStorage.setItem('mindflipper_notes', JSON.stringify(stickyNotes));
  }, [stickyNotes]);

  useEffect(() => {
    localStorage.setItem('mindflipper_theme', currentTheme.id);
  }, [currentTheme]);

  useEffect(() => {
    if (chatEndRef.current) {
        chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [displayJournal?.aiChatHistory, isChatting]);

  // Handle Journal Switching with Animation
  const switchJournal = (id: string | null) => {
      if (id === displayJournalId) return;

      if (displayJournalId === null && id !== null) {
          // Opening book for first time
          setDisplayJournalId(id);
          setCurrentJournalId(id);
          return;
      }
      
      if (id === null) {
          // Closing book
          setDisplayJournalId(null);
          setCurrentJournalId(null);
          return;
      }

      // Turning Page
      setIsPageTurning(true);
      setTimeout(() => {
          setDisplayJournalId(id);
          setCurrentJournalId(id);
          setIsPageTurning(false);
      }, 300); // Wait for half animation
  };

  // Handlers
  const handleStartNewJournal = () => {
    setIsSetupMode(true);
  };

  const createJournal = (emotion: string, tags: string[]) => {
    const newJournal: JournalEntry = {
      id: uuidv4(),
      date: new Date().toISOString(),
      emotion,
      tags,
      content: '',
      stickers: [],
      aiChatHistory: []
    };
    setJournals(prev => [...prev, newJournal]);
    // Small delay to allow state update before switching
    setTimeout(() => switchJournal(newJournal.id), 50);
    setIsSetupMode(false);
  };

  const updateJournalContent = (text: string) => {
    if (!displayJournalId) return;
    setJournals(journals.map(j => j.id === displayJournalId ? { ...j, content: text } : j));
  };

  const addSticker = (emoji: string) => {
    if (!displayJournalId) return;
    // Add to center of page initially
    const sticker: Sticker = { id: uuidv4(), url: emoji, x: 150, y: 150 }; 
    
    setJournals(journals.map(j => {
      if (j.id === displayJournalId) {
        return { ...j, stickers: [...j.stickers, sticker] };
      }
      return j;
    }));
  };

  const updateStickerPosition = (updatedSticker: Sticker) => {
     if (!displayJournalId) return;
     setJournals(journals.map(j => {
        if (j.id === displayJournalId) {
            return {
                ...j,
                stickers: j.stickers.map(s => s.id === updatedSticker.id ? updatedSticker : s)
            }
        }
        return j;
     }));
  };

  const handleFlipMind = async () => {
    if (!displayJournal) return;
    setIsFlipping(true);
    const result = await flipThoughts(displayJournal.content, displayJournal.tags);
    setJournals(journals.map(j => j.id === displayJournalId ? { ...j, flippedContent: result } : j));
    setIsFlipping(false);
  };

  const handleFlipDecision = (index: number, action: 'accept' | 'dismiss') => {
    if (!displayJournal || !displayJournal.flippedContent) return;
    
    const newFlippedContent = [...displayJournal.flippedContent];
    newFlippedContent[index].status = action === 'accept' ? 'accepted' : 'dismissed';
    
    setJournals(journals.map(j => j.id === displayJournalId ? { ...j, flippedContent: newFlippedContent } : j));
  };

  const handleChat = async () => {
    if (!displayJournal || !chatInput.trim()) return;
    setIsChatting(true);
    const userMsg = chatInput;
    setChatInput("");
    
    const updatedHistory = [
        ...(displayJournal.aiChatHistory || []),
        { role: 'user' as const, text: userMsg }
    ];
    
    setJournals(prev => prev.map(j => j.id === displayJournalId ? { ...j, aiChatHistory: updatedHistory } : j));

    try {
        const response = await chatWithPsy(updatedHistory, userMsg);
        const finalHistory = [...updatedHistory, { role: 'model' as const, text: response }];
        setJournals(prev => prev.map(j => j.id === displayJournalId ? { ...j, aiChatHistory: finalHistory } : j));
    } catch (e) {
        console.error(e);
    } finally {
        setIsChatting(false);
    }
  };

  const handleSave = () => {
      // Manual save trigger visual feedback
      const btn = document.getElementById('save-btn');
      if(btn) {
          btn.textContent = "Saved!";
          setTimeout(() => btn.textContent = "Save", 2000);
      }
      localStorage.setItem('mindflipper_journals', JSON.stringify(journals));
  };

  // Sticky Notes Logic
  const createStickyNote = (x: number, y: number) => {
    const color = STICKY_COLORS[Math.floor(Math.random() * STICKY_COLORS.length)];
    setStickyNotes([...stickyNotes, { id: uuidv4(), text: '', x, y, color }]);
  };
  
  const updateStickyNote = (updated: StickyNoteData) => {
    setStickyNotes(stickyNotes.map(n => n.id === updated.id ? updated : n));
  };
  
  const deleteStickyNote = (id: string) => {
    setStickyNotes(stickyNotes.filter(n => n.id !== id));
  };

  return (
    <div className={`relative w-full h-screen overflow-hidden ${currentTheme.bgClass} transition-colors duration-700`}>
      {/* Background Sticky Notes Layer */}
      <StickyNotesBoard 
        notes={stickyNotes} 
        onCreateNote={createStickyNote} 
        onUpdateNote={updateStickyNote} 
        onDeleteNote={deleteStickyNote} 
      />

      {/* Header / Top Bar */}
      <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-center z-40 pointer-events-none select-none">
        <div className="flex items-center gap-6 pointer-events-auto">
          {/* Handwritten Logo */}
          <h1 className={`text-4xl font-logo font-bold ${currentTheme.textClass} flex items-center gap-2 drop-shadow-md`}>
            MindFlipper <span className="text-sm opacity-60 font-sans tracking-widest mt-2">v2.0</span>
          </h1>
          <button 
            onClick={() => setShowHistoryFilter(!showHistoryFilter)}
            className="p-3 rounded-full bg-white/20 backdrop-blur hover:bg-white/40 transition-all text-current shadow-lg"
            title="History"
          >
            <History size={24} />
          </button>
        </div>

        <div className="flex items-center gap-4 pointer-events-auto">
             <div className="relative">
                <button 
                  onClick={() => setShowThemePicker(!showThemePicker)}
                  className={`flex items-center gap-2 px-6 py-2 rounded-full shadow-lg transition-all ${currentTheme.accentClass} font-bold`}
                >
                  <Settings size={18} /> Theme
                </button>
                {showThemePicker && (
                    <div className="absolute right-0 top-14 bg-white rounded-xl shadow-2xl p-4 w-72 grid grid-cols-2 gap-3 z-50 border border-gray-100">
                        {THEMES.map(t => (
                            <button 
                                key={t.id} 
                                onClick={() => { setCurrentTheme(t); setShowThemePicker(false); }}
                                className={`text-sm p-3 rounded-lg border font-medium transition-all ${t.id === currentTheme.id ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-gray-200 hover:bg-gray-50'}`}
                            >
                                {t.name}
                            </button>
                        ))}
                    </div>
                )}
             </div>
        </div>
      </div>

      {/* Sidebar Filter Drawer */}
      <div className={`absolute left-0 top-0 bottom-0 w-96 bg-white/90 backdrop-blur-xl shadow-2xl z-50 transform transition-transform duration-300 p-8 ${showHistoryFilter ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex justify-between items-center mb-8">
            <h2 className="text-2xl font-bold text-gray-800 font-sans">Your Journal</h2>
            <button onClick={() => setShowHistoryFilter(false)} className="p-2 hover:bg-gray-100 rounded-full"><X className="text-gray-500"/></button>
        </div>
        <button onClick={handleStartNewJournal} className="w-full py-4 mb-8 bg-indigo-600 text-white rounded-2xl flex items-center justify-center gap-3 font-bold shadow-xl hover:bg-indigo-700 transition-transform hover:scale-[1.02]">
            <Plus size={24} /> New Entry
        </button>
        <div className="space-y-4 overflow-y-auto h-[65vh] journal-scroll pr-2">
            {journals.sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime()).map(j => (
                <div 
                    key={j.id} 
                    onClick={() => { switchJournal(j.id); setShowHistoryFilter(false); }}
                    className={`p-5 rounded-xl border transition-all cursor-pointer group ${j.id === displayJournalId ? 'bg-indigo-50 border-indigo-200 shadow-md' : 'bg-white border-gray-100 hover:border-indigo-200 hover:shadow-md'}`}
                >
                    <div className="flex justify-between items-start mb-2">
                        <div className="flex items-center gap-2">
                            <span className="text-2xl">{EMOTION_ICONS[j.emotion] || '😶'}</span>
                            <span className="font-semibold text-gray-700 text-sm">{j.emotion}</span>
                        </div>
                        <span className="text-xs text-gray-400 font-mono">{new Date(j.date).toLocaleDateString()}</span>
                    </div>
                    <div className="flex gap-1.5 flex-wrap mb-3">
                        {j.tags.slice(0, 3).map(t => (
                            <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200 uppercase tracking-wide">{t}</span>
                        ))}
                    </div>
                    <div className="text-sm text-gray-600 line-clamp-2 italic font-hand">{j.content || "Empty entry..."}</div>
                </div>
            ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="relative z-10 w-full h-full flex items-center justify-center p-4 md:p-8 perspective-1500">
        
        {!displayJournal ? (
           // Empty State / Dashboard
           <div className="text-center animate-fade-in pointer-events-auto relative z-20">
             <div className={`w-32 h-32 ${currentTheme.bookBgClass} rounded-full flex items-center justify-center mx-auto mb-8 shadow-2xl ring-4 ring-white/20`}>
                <Book size={64} className={currentTheme.textClass} />
             </div>
             <h2 className={`text-5xl font-bold mb-4 ${currentTheme.textClass} drop-shadow-sm font-logo`}>MindFlipper</h2>
             <p className={`text-xl mb-10 opacity-80 ${currentTheme.textClass} font-sans max-w-md mx-auto leading-relaxed`}>
               Journal your thoughts. Reframe your perspective. Find your peace.
             </p>
             <button 
               onClick={handleStartNewJournal}
               className={`px-10 py-5 rounded-2xl text-xl font-bold shadow-2xl hover:scale-105 transition-all active:scale-95 ${currentTheme.accentClass} flex items-center gap-3 mx-auto`}
             >
               <Plus size={24}/> Start New Page
             </button>
           </div>
        ) : (
          // The Book Interface (3D)
          <div className="book-container relative w-full max-w-7xl h-[85vh] flex items-center justify-center animate-slide-up pointer-events-auto">
             
             {/* 3D Book Wrapper */}
            <div className={`relative w-full h-full flex transition-transform duration-500 transform-style-3d ${isPageTurning ? 'page-turn-exit' : 'page-turn-enter'}`}>
                
                {/* Bookmarks */}
                <Bookmarks 
                    total={journals.length} 
                    current={currentJournalIndex} 
                    onSelect={(idx) => switchJournal(journals[idx].id)} 
                    theme={currentTheme}
                />

                {/* Left Page (Editor) */}
                <div className={`relative flex-1 ${currentTheme.bookBgClass} ${currentTheme.textClass} rounded-l-2xl shadow-book z-20 flex flex-col overflow-hidden border-r border-black/5`}>
                    <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-r from-black/5 to-transparent z-10 pointer-events-none"></div>
                    
                    <div className="p-8 md:p-12 h-full flex flex-col relative">
                        {/* Header Info */}
                        <div className="flex justify-between items-center mb-6 border-b-2 border-dashed border-black/10 pb-4">
                            <div className="flex items-center gap-4">
                                <span className="text-5xl drop-shadow-md hover:scale-110 transition-transform cursor-help" title={displayJournal.emotion}>
                                    {EMOTION_ICONS[displayJournal.emotion] || '😶'}
                                </span>
                                <div className="flex flex-col gap-1">
                                    <span className="text-xs opacity-50 uppercase tracking-widest font-bold">{new Date(displayJournal.date).toDateString()}</span>
                                    <div className="flex gap-2 mt-1 flex-wrap">
                                        {displayJournal.tags.map(t => {
                                             const colorClass = TAG_COLORS[t] || 'bg-gray-200 text-gray-800 border-gray-300';
                                             return <span key={t} className={`text-[10px] px-2 py-1 rounded-full border ${colorClass} font-bold uppercase`}>{t}</span>
                                        })}
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Editor Area Wrapper */}
                        <div className="relative flex-1 w-full">
                             {/* Draggable Stickers Layer */}
                            {displayJournal.stickers.map(s => (
                                <DraggableSticker key={s.id} sticker={s} onUpdate={updateStickerPosition} />
                            ))}

                            {/* Textarea */}
                            <textarea 
                                ref={editorRef}
                                className={`w-full h-full bg-transparent resize-none focus:outline-none ${currentTheme.fontClass} text-xl leading-9 p-4 relative z-10`}
                                placeholder="Dear Diary, today I felt..."
                                value={displayJournal.content}
                                onChange={(e) => updateJournalContent(e.target.value)}
                                spellCheck={false}
                            />
                        </div>
                        
                        {/* Collapsible Sticker Picker */}
                        <div className={`absolute bottom-6 left-12 z-40 transition-all duration-300 ${showStickerPicker ? 'w-auto' : 'w-12'}`}>
                             {showStickerPicker ? (
                                 <div className="bg-white/90 backdrop-blur-md rounded-2xl shadow-xl border border-gray-200 p-3 flex flex-col items-start animate-fade-in-up">
                                    <div className="flex justify-between w-full items-center mb-2 border-b pb-1">
                                        <span className="text-xs font-bold text-gray-500 uppercase">Decorate</span>
                                        <button onClick={() => setShowStickerPicker(false)} className="text-gray-400 hover:text-red-500"><ChevronDown size={16}/></button>
                                    </div>
                                    <div className="grid grid-cols-5 gap-2 max-h-32 overflow-y-auto p-1 custom-scrollbar">
                                        {STICKER_ASSETS.map(s => (
                                            <button key={s} onClick={() => addSticker(s)} className="text-2xl hover:scale-125 transition-transform p-1">
                                                {s}
                                            </button>
                                        ))}
                                    </div>
                                 </div>
                             ) : (
                                 <button 
                                    onClick={() => setShowStickerPicker(true)}
                                    className="w-12 h-12 rounded-full bg-indigo-500 text-white shadow-lg flex items-center justify-center hover:bg-indigo-600 transition-all hover:rotate-12"
                                    title="Open Stickers"
                                 >
                                     <StickerIcon size={24} />
                                 </button>
                             )}
                        </div>
                    </div>
                </div>

                {/* Spine */}
                <div className="w-12 h-[98%] bg-gradient-to-r from-gray-400 via-gray-200 to-gray-400 shadow-inner z-10 rounded-sm self-center -mx-4 book-spine"></div>

                {/* Right Page (AI Flip & Chat) */}
                <div className={`relative flex-1 ${currentTheme.bookBgClass} ${currentTheme.textClass} rounded-r-2xl shadow-book z-20 flex flex-col overflow-hidden border-l border-black/5`}>
                     {/* Thickness Illusion on the right edge */}
                     <div className="absolute right-0 top-2 bottom-2 w-3 rounded-r-sm thickness-right opacity-80 pointer-events-none"></div>
                     <div className="absolute left-0 top-0 bottom-0 w-12 bg-gradient-to-l from-black/5 to-transparent z-10 pointer-events-none"></div>

                    <div className="p-8 md:p-12 h-full flex flex-col">
                        {/* Flip Logic View */}
                        <div className="flex-1 overflow-y-auto journal-scroll mb-6 pr-4 pl-2 relative">
                            {!displayJournal.flippedContent ? (
                                <div className="flex flex-col items-center justify-center h-full opacity-40 select-none">
                                    <Wand2 size={64} className="mb-6 text-current"/>
                                    <p className="text-center font-hand text-2xl max-w-xs leading-loose">
                                        Write your thoughts on the left.<br/>
                                        When you are ready,<br/>let's see a new perspective.
                                    </p>
                                </div>
                            ) : (
                                <div className={`text-xl leading-9 ${currentTheme.fontClass}`}>
                                    {displayJournal.flippedContent.map((seg, idx) => {
                                        if (!seg.isFlipped) return <span key={idx}>{seg.original}</span>;
                                        
                                        if (seg.status === 'dismissed') return <span key={idx}>{seg.original}</span>;
                                        
                                        const isPending = seg.status === 'pending';
                                        
                                        return (
                                            <span key={idx} className="relative group inline-block mx-1">
                                                <span className={`${isPending ? 'line-through decoration-red-400 decoration-4 decoration-wavy text-gray-400' : 'line-through opacity-30'}`}>
                                                    {seg.original}
                                                </span>
                                                
                                                <span className={`ml-2 font-bold px-1 rounded transition-colors ${isPending ? 'text-indigo-700 bg-indigo-100 ring-2 ring-indigo-200' : 'text-emerald-700 bg-emerald-50'}`}>
                                                    {seg.replacement}
                                                </span>

                                                {isPending && (
                                                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 bg-white shadow-2xl rounded-xl p-2 flex gap-2 z-50 opacity-0 group-hover:opacity-100 transition-all scale-95 group-hover:scale-100 border border-gray-100">
                                                        <button 
                                                            onClick={() => handleFlipDecision(idx, 'dismiss')}
                                                            className="p-2 rounded-lg hover:bg-red-50 text-red-500 transition-colors" title="Dismiss"
                                                        >
                                                            <X size={18}/>
                                                        </button>
                                                        <div className="w-px bg-gray-200 mx-1"></div>
                                                        <button 
                                                            onClick={() => handleFlipDecision(idx, 'accept')}
                                                            className="p-2 rounded-lg hover:bg-green-50 text-green-500 transition-colors" title="Keep"
                                                        >
                                                            <Check size={18}/>
                                                        </button>
                                                    </div>
                                                )}
                                            </span>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Action Bar / Chat */}
                        <div className="border-t-2 border-dashed border-black/10 pt-6">
                            {!displayJournal.flippedContent ? (
                                <button 
                                    onClick={handleFlipMind}
                                    disabled={isFlipping || !displayJournal.content.trim()}
                                    className={`w-full py-4 rounded-xl font-bold text-white text-lg flex items-center justify-center gap-3 transition-all transform hover:scale-[1.02] active:scale-95 luminous-btn ${isFlipping ? 'bg-gray-400' : 'bg-indigo-600 shadow-glow'}`}
                                >
                                    {isFlipping ? 'Reading your mind...' : 'Flip Your Mind'} <Wand2 size={24}/>
                                </button>
                            ) : (
                                <div className="flex flex-col gap-3 h-56">
                                    <div className="flex-1 bg-white/50 rounded-xl p-3 overflow-y-auto text-sm journal-scroll border border-black/5">
                                        {displayJournal.aiChatHistory?.length === 0 && (
                                            <p className="text-gray-400 text-center mt-6 italic flex flex-col items-center gap-2">
                                                <MessageCircle size={24} className="opacity-50"/>
                                                Talk to your AI companion...
                                            </p>
                                        )}
                                        {displayJournal.aiChatHistory?.map((msg, i) => (
                                            <div key={i} className={`mb-3 flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                                                <span className={`px-4 py-3 rounded-2xl max-w-[85%] text-sm shadow-sm ${
                                                    msg.role === 'user' 
                                                    ? 'bg-indigo-100 text-indigo-900 rounded-br-none' 
                                                    : 'bg-white border border-gray-100 text-gray-800 rounded-bl-none'
                                                }`}>
                                                    {msg.text}
                                                </span>
                                            </div>
                                        ))}
                                        {isChatting && <div className="text-xs text-gray-400 ml-4 animate-pulse">Typing...</div>}
                                        <div ref={chatEndRef}></div>
                                    </div>
                                    <div className="flex gap-2">
                                        <input 
                                            type="text" 
                                            value={chatInput}
                                            onChange={(e) => setChatInput(e.target.value)}
                                            onKeyDown={(e) => e.key === 'Enter' && handleChat()}
                                            placeholder="Tell me more..."
                                            className="flex-1 px-4 py-3 rounded-xl bg-white/80 border border-gray-200 focus:bg-white focus:ring-2 focus:ring-indigo-300 outline-none transition-all shadow-inner"
                                        />
                                        <button 
                                            onClick={handleChat}
                                            disabled={isChatting}
                                            className="p-3 bg-indigo-500 text-white rounded-xl hover:bg-indigo-600 shadow-lg transition-transform hover:scale-105"
                                        >
                                            <MessageCircle size={24} />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Bottom Actions (Outside Book) */}
                <div className="absolute -bottom-16 right-0 flex gap-4">
                     <button 
                        id="save-btn"
                        onClick={handleSave} 
                        className="px-8 py-3 bg-white text-gray-800 font-bold rounded-full shadow-lg hover:shadow-xl hover:-translate-y-1 transition-all flex items-center gap-2"
                    >
                        <Save size={18} /> Save
                    </button>
                    <button 
                        onClick={() => switchJournal(null)} 
                        className="px-8 py-3 bg-red-500 text-white font-bold rounded-full shadow-lg hover:shadow-xl hover:bg-red-600 hover:-translate-y-1 transition-all flex items-center gap-2"
                    >
                        <LogOut size={18} /> Quit
                    </button>
                </div>

            </div>
          </div>
        )}
      </div>

      {/* Setup Modal Overlay */}
      {isSetupMode && (
        <SetupModal onComplete={createJournal} onCancel={() => setIsSetupMode(false)} existingTags={[]} />
      )}
    </div>
  );
};

export default App;