import React from 'react';
import { MessageCircle } from 'lucide-react';

export default function FloatingAssistant(){
  return (
    <button title="AI Assistant" className="fixed right-6 bottom-6 bg-accent text-white p-3 rounded-full shadow-lg flex items-center justify-center">
      <MessageCircle className="w-5 h-5" />
    </button>
  );
}
