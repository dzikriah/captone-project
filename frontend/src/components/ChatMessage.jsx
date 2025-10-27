/**
 * ChatMessage Component
 * Menampilkan bubble pesan dari user atau bot
 * 
 * Props:
 * - message: object { role, content, citations, timestamp, isError }
 */

export default function ChatMessage({ message }) {
  const isUser = message.role === 'user';
  const isError = message.isError;

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`flex gap-3 max-w-[75%] ${isUser ? 'flex-row-reverse' : 'flex-row'}`}>
        {/* Avatar */}
        <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
          isUser 
            ? 'bg-blue-500 text-white' 
            : isError 
              ? 'bg-red-500 text-white'
              : 'bg-gray-200 text-gray-700'
        }`}>
          {isUser ? 'U' : '🤖'}
        </div>

        {/* Message Bubble */}
        <div className="flex flex-col gap-2">
          <div className={`rounded-2xl px-4 py-3 ${
            isUser 
              ? 'bg-blue-500 text-white rounded-br-sm' 
              : isError
                ? 'bg-red-50 text-red-800 border border-red-200 rounded-bl-sm'
                : 'bg-white text-gray-800 border border-gray-200 rounded-bl-sm shadow-sm'
          }`}>
            {/* Message Content */}
            <p className="text-sm leading-relaxed whitespace-pre-wrap">
              {message.content}
            </p>
          </div>

          {/* Citations (hanya untuk bot messages) */}
          {!isUser && message.citations && message.citations.length > 0 && (
            <div className="flex flex-wrap gap-2 px-1">
              <span className="text-xs text-gray-500">Sumber:</span>
              {message.citations.map((citation, index) => (
                <span 
                  key={index}
                  className="text-xs bg-gray-100 text-gray-600 px-2 py-1 rounded hover:bg-gray-200 cursor-help"
                  title={citation.title || citation.docId}
                >
                  [{citation.ref}] {citation.docId?.substring(0, 20)}
                  {citation.docId?.length > 20 ? '...' : ''}
                </span>
              ))}
            </div>
          )}

          {/* Timestamp */}
          <span className="text-xs text-gray-400 px-1">
            {new Date(message.timestamp).toLocaleTimeString('id-ID', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </span>
        </div>
      </div>
    </div>
  );
}
