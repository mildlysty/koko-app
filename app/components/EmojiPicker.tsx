"use client";
import { useState } from "react";
import EmojiPicker, { EmojiClickData, Theme } from 'emoji-picker-react';
import { Smile } from "lucide-react";

export default function EmojiButton({ onSelect }: { onSelect: (emoji: string) => void }) {
  const [showPicker, setShowPicker] = useState(false);

  return (
    <div className="relative">
      <button 
        type="button"
        onClick={() => setShowPicker(!showPicker)} 
        className="hover:bg-green-500/10 p-2 rounded-full transition text-green-500"
      >
        <Smile size={20} />
      </button>

      {showPicker && (
        <>
          <div className="fixed inset-0 z-[90]" onClick={() => setShowPicker(false)}></div>
          <div className="absolute top-12 left-0 z-[100] shadow-2xl">
            <EmojiPicker 
              theme={Theme.DARK}
              onEmojiClick={(emojiData: EmojiClickData) => {
                onSelect(emojiData.emoji);
                setShowPicker(false);
              }}
            />
          </div>
        </>
      )}
    </div>
  );
}