import React, { useRef, useState, useEffect } from 'react';
import { StickyNoteData } from '../types';
import { X } from 'lucide-react';

interface StickyNotesBoardProps {
  notes: StickyNoteData[];
  onUpdateNote: (note: StickyNoteData) => void;
  onDeleteNote: (id: string) => void;
  onCreateNote: (x: number, y: number) => void;
}

const StickyNote: React.FC<{ 
  note: StickyNoteData; 
  onUpdate: (n: StickyNoteData) => void; 
  onDelete: (id: string) => void 
}> = ({ note, onUpdate, onDelete }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const noteRef = useRef<HTMLDivElement>(null);

  const handleMouseDown = (e: React.MouseEvent) => {
    // Only drag if not clicking textarea or delete button
    if ((e.target as HTMLElement).tagName === 'TEXTAREA' || (e.target as HTMLElement).tagName === 'BUTTON') return;
    
    setIsDragging(true);
    setOffset({
      x: e.clientX - note.x,
      y: e.clientY - note.y
    });
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isDragging) {
        onUpdate({
          ...note,
          x: e.clientX - offset.x,
          y: e.clientY - offset.y
        });
      }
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
  }, [isDragging, offset, note, onUpdate]);

  return (
    <div
      ref={noteRef}
      onMouseDown={handleMouseDown}
      className={`absolute w-48 h-48 p-4 shadow-lg transform rotate-1 cursor-move transition-shadow ${note.color}`}
      style={{ left: note.x, top: note.y, zIndex: isDragging ? 50 : 10 }}
    >
      <button 
        onClick={() => onDelete(note.id)}
        className="absolute top-1 right-1 text-gray-500 hover:text-red-500 p-1 opacity-0 hover:opacity-100 transition-opacity"
      >
        <X size={14} />
      </button>
      <textarea
        className="w-full h-full bg-transparent resize-none focus:outline-none font-hand text-gray-700 text-lg"
        placeholder="Quick note..."
        value={note.text}
        onChange={(e) => onUpdate({ ...note, text: e.target.value })}
      />
    </div>
  );
};

export const StickyNotesBoard: React.FC<StickyNotesBoardProps> = ({ notes, onUpdateNote, onDeleteNote, onCreateNote }) => {
  const handleDoubleClick = (e: React.MouseEvent) => {
    // Don't create if clicking on existing note or book area (simplified check)
    if ((e.target as HTMLElement).closest('.journal-book') || (e.target as HTMLElement).closest('textarea')) return;
    onCreateNote(e.clientX, e.clientY);
  };

  return (
    <div className="absolute inset-0 pointer-events-auto" onDoubleClick={handleDoubleClick}>
      {notes.map(note => (
        <StickyNote key={note.id} note={note} onUpdate={onUpdateNote} onDelete={onDeleteNote} />
      ))}
    </div>
  );
};
