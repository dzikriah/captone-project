import { useEffect, useRef } from 'react';
import { useChat } from '../context/ChatContext';
import ChatMessage from './ChatMessage';

/**
 * ChatWindow Component
 * Area utama untuk menampilkan percakapan
 * 
 * Features:
 * - Auto scroll ke bawah saat ada message baru
 * - Loading indicator
 * - Empty state
 */

export default function ChatWindow() {
  const { messages, loading } = useChat();
  const chatEndRef = useRef(null);

  /**
   * Auto scroll ke bawah setiap ada message baru
   * useEffect akan run setiap kali messages array berubah
   */
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div 
      id="chat-container"
      className="flex-1 overflow-y-auto px-4 py-6 space-y-4 bg-gray-50 scrollbar-thin"
    >
      {/* Empty State - tampil jika belum ada messages */}
      {messages.length === 0 && !loading && (
        <div className="flex flex-col items-center justify-center h-full text-center px-4">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mb-4">
            <span className="text-3xl">💬</span>
          </div>
          <h3 className="text-lg font-semibold text-gray-800 mb-2">
            Selamat Datang!
          </h3>
          <p className="text-gray-600 max-w-md">
            Tanyakan apa saja tentang persiapan bekerja di Korea dan Jepang.
            Saya akan membantu dengan informasi dari dokumen resmi.
          </p>
        </div>
      )}

      {/* Messages List */}
      {messages.map((message) => (
        <ChatMessage key={message.id} message={message} />
      ))}

      {/* Loading Indicator - tampil saat model sedang berpikir */}
      {loading && (
        <div className="flex justify-start mb-4">
          <div className="flex gap-3 max-w-[75%]">
            <div className="flex-shrink-0 w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center">
              🤖
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-sm px-4 py-3 shadow-sm">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Scroll anchor - element untuk auto scroll */}
      <div ref={chatEndRef} />
    </div>
  );
}
