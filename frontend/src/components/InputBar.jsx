import { useState } from 'react';
import { useChat } from '../context/ChatContext';
import VoiceButton from './VoiceButton';

/**
 * InputBar Component
 * Input field dan tombol kirim untuk user bertanya
 * 
 * Features:
 * - Text input dengan auto-resize
 * - Kirim dengan Enter (Shift+Enter untuk new line)
 * - Disabled saat loading
 * - Voice button placeholder
 */

export default function InputBar() {
  const { sendMessage, loading } = useChat();
  const [input, setInput] = useState('');

  /**
   * Handle submit form
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!input.trim() || loading) return;

    // Kirim message
    await sendMessage(input.trim());
    
    // Clear input
    setInput('');
  };

  /**
   * Handle keyboard shortcuts
   * Enter = kirim
   * Shift + Enter = new line
   */
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="border-t border-gray-200 bg-white px-4 py-4">
      <form onSubmit={handleSubmit} className="max-w-4xl mx-auto">
        <div className="flex items-end gap-2">
          {/* Text Input */}
          <div className="flex-1 relative">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Tanyakan tentang bekerja di Korea atau Jepang..."
              disabled={loading}
              rows={1}
              className="w-full px-4 py-3 pr-12 border border-gray-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none disabled:bg-gray-50 disabled:cursor-not-allowed"
              style={{
                minHeight: '48px',
                maxHeight: '120px',
              }}
            />
            
            {/* Voice Button - positioned inside textarea */}
            <div className="absolute right-2 bottom-2">
              <VoiceButton />
            </div>
          </div>

          {/* Send Button */}
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="flex-shrink-0 w-12 h-12 rounded-full bg-blue-500 text-white hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center"
            aria-label="Kirim pesan"
          >
            {loading ? (
              <svg 
                className="animate-spin w-5 h-5" 
                fill="none" 
                viewBox="0 0 24 24"
              >
                <circle 
                  className="opacity-25" 
                  cx="12" 
                  cy="12" 
                  r="10" 
                  stroke="currentColor" 
                  strokeWidth="4"
                />
                <path 
                  className="opacity-75" 
                  fill="currentColor" 
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
            ) : (
              <svg 
                className="w-5 h-5" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path 
                  strokeLinecap="round" 
                  strokeLinejoin="round" 
                  strokeWidth={2} 
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" 
                />
              </svg>
            )}
          </button>
        </div>

        {/* Helper text */}
        <div className="mt-2 px-2 text-xs text-gray-500">
          Tekan <kbd className="px-1.5 py-0.5 bg-gray-100 border border-gray-300 rounded">Enter</kbd> untuk kirim, 
          <kbd className="px-1.5 py-0.5 bg-gray-100 border border-gray-300 rounded ml-1">Shift + Enter</kbd> untuk baris baru
        </div>
      </form>
    </div>
  );
}
