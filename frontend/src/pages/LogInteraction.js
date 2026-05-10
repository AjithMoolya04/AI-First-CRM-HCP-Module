import React, { useState, useRef, useEffect } from 'react';
import { useDispatch } from 'react-redux';
import { addInteraction } from '../redux/slices/interactionsSlice';
import Card from '../components/Card';
import { toast } from 'react-toastify';
import { logInteraction as apiLogInteraction, parseInteraction as apiParseInteraction } from '../services/api';

export default function LogInteraction() {
  const dispatch = useDispatch();
  
  // Form State
  const [formData, setFormData] = useState({
    doctor_name: '',
    hospital: '',
    type: 'In-person',
    date: new Date().toISOString().split('T')[0],
    time: '10:00',
    attendees: '',
    notes: '',
    sentiment: 'neutral',
    products: [],
    follow_ups: [],
  });

  // UI State
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const chatRef = useRef(null);

  // Sync scroll on new messages
  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [messages]);

  const handleInputChange = (field, value) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    setSending(true);
    try {
      // Send the current data to be finalized and persisted
      const resp = await apiLogInteraction("Finalizing and saving this interaction", formData);
      dispatch(addInteraction(resp));
      toast.success('Interaction saved successfully!');
      
      // Reset
      setFormData({
        doctor_name: '',
        hospital: '',
        type: 'In-person',
        date: new Date().toISOString().split('T')[0],
        time: '10:00',
        attendees: '',
        notes: '',
        sentiment: 'neutral',
        products: [],
        follow_ups: [],
      });
      setMessages([]);
    } catch (err) {
      console.error(err);
      toast.error('Failed to save interaction. Check backend connection.');
    } finally {
      setSending(false);
    }
  };

  const sendChat = async () => {
    if (!chatInput.trim() || sending) return;

    const userMessage = chatInput.trim();
    setChatInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setSending(true);

    try {
      // Pass the current formData so the AI knows what to "edit"
      const result = await apiParseInteraction(userMessage, formData);
      console.log("--- AI Parsed Result ---", result);
      
      // Update form with AI returned data
      if (result.data) {
        console.log("--- Updating Form Data with ---", result.data);
        setFormData(prev => ({ ...prev, ...result.data }));
      }

      // Add AI response to chat
      setMessages(prev => {
        const newMessages = [...prev, { role: 'assistant', text: result.message || "I've processed your request." }];
        
        // Check for UI actions to render
        if (result.ui_actions && result.ui_actions.length > 0) {
          result.ui_actions.forEach(action => {
            newMessages.push({
              role: 'assistant',
              ui_action: action.ui_action,
              data: action
            });
          });
        }
        
        return newMessages;
      });
      toast.info('AI assistant responded.');

      // Automatically trigger save if the AI called the save_interaction tool
      if (result.save_triggered) {
        console.log("--- AI Triggered Save ---");
        handleSave();
      }
    } catch (err) {
      console.error(err);
      toast.error('AI assistant is offline.');
    } finally {
      setSending(false);
    }
  };

  const onChatKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChat();
    }
  };

  return (
    <div className="min-h-[calc(100vh-100px)] p-4 lg:p-8 bg-gradient-to-br from-slate-50 to-indigo-50/30">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 h-full">
        
        {/* Left Panel: The Form */}
        <div className="lg:col-span-6 xl:col-span-7 animate-in fade-in slide-in-from-left duration-500">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Interaction Details</h1>
              <p className="text-slate-500 mt-1">Managed via AI Assistant on the right</p>
            </div>
            <div className="hidden sm:flex items-center gap-2 bg-white/50 backdrop-blur-sm px-4 py-2 rounded-full border border-slate-200 shadow-sm">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
              <span className="text-xs font-medium text-slate-600 uppercase tracking-wider">AI Sync Active</span>
            </div>
          </div>

          <Card className="p-8 border-none shadow-xl shadow-indigo-100/50 bg-white/80 backdrop-blur-md rounded-3xl">
            <form onSubmit={handleSave} className="space-y-8">
              
              {/* Core Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 ml-1">HCP Name</label>
                  <input
                    value={formData.doctor_name}
                    onChange={e => handleInputChange('doctor_name', e.target.value)}
                    className="w-full bg-slate-50/50 border border-slate-200 rounded-2xl p-4 focus:ring-4 focus:ring-indigo-100 focus:border-indigo-400 transition-all outline-none text-slate-800 placeholder-slate-400"
                    placeholder="e.g. Dr. John Smith"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 ml-1">Hospital / Clinic</label>
                  <input
                    value={formData.hospital}
                    onChange={e => handleInputChange('hospital', e.target.value)}
                    className="w-full bg-slate-50/50 border border-slate-200 rounded-2xl p-4 focus:ring-4 focus:ring-indigo-100 focus:border-indigo-400 transition-all outline-none text-slate-800 placeholder-slate-400"
                    placeholder="e.g. Mayo Clinic"
                  />
                </div>
              </div>

              {/* Logistics */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 ml-1">Date</label>
                  <input
                    type="date"
                    value={formData.date}
                    onChange={e => handleInputChange('date', e.target.value)}
                    className="w-full bg-slate-50/50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-100 transition-all outline-none"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 ml-1">Time</label>
                  <input
                    type="time"
                    value={formData.time}
                    onChange={e => handleInputChange('time', e.target.value)}
                    className="w-full bg-slate-50/50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-100 transition-all outline-none"
                  />
                </div>
                <div className="md:col-span-2 space-y-2">
                  <label className="text-sm font-semibold text-slate-700 ml-1">Interaction Type</label>
                  <select
                    value={formData.type}
                    onChange={e => handleInputChange('type', e.target.value)}
                    className="w-full bg-slate-50/50 border border-slate-200 rounded-xl p-3 focus:ring-2 focus:ring-indigo-100 transition-all outline-none appearance-none"
                  >
                    <option>In-person</option>
                    <option>Virtual Call</option>
                    <option>Email</option>
                    <option>Lunch & Learn</option>
                  </select>
                </div>
              </div>

              {/* Discussion */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">Discussion Topics & Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={e => handleInputChange('notes', e.target.value)}
                  rows={5}
                  className="w-full bg-slate-50/50 border border-slate-200 rounded-2xl p-4 focus:ring-4 focus:ring-indigo-100 transition-all outline-none text-slate-800"
                  placeholder="Paste raw conversation or summaries..."
                />
              </div>

              {/* Sentiment & Products */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4 border-t border-slate-100">
                <div className="space-y-4">
                  <label className="text-sm font-semibold text-slate-700">Inferred HCP Sentiment</label>
                  <div className="flex p-1 bg-slate-100 rounded-2xl w-fit">
                    {['negative', 'neutral', 'positive'].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => handleInputChange('sentiment', s)}
                        className={`px-6 py-2 rounded-xl text-sm font-medium transition-all ${
                          formData.sentiment === s 
                          ? 'bg-white shadow-sm text-indigo-600' 
                          : 'text-slate-500 hover:text-slate-700'
                        }`}
                      >
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-sm font-semibold text-slate-700">Follow-up Summary</label>
                  <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100 text-sm text-indigo-700 italic">
                    {formData.follow_ups.length > 0 
                      ? formData.follow_ups.map(f => f.action).join(', ')
                      : 'No follow-up actions suggested yet.'}
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-6">
                <button
                  type="submit"
                  disabled={sending || !formData.doctor_name}
                  className="group flex items-center gap-2 px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl shadow-lg shadow-indigo-200 transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50 disabled:grayscale"
                >
                  <span className="font-bold">Save Interaction</span>
                  <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </button>
              </div>
            </form>
          </Card>
        </div>

        {/* Right Panel: AI Chat */}
        <aside className="lg:col-span-6 xl:col-span-5 lg:h-[calc(100vh-160px)] lg:sticky lg:top-8 animate-in fade-in slide-in-from-right duration-500">
          <div className="flex flex-col h-full bg-slate-900 rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-800">
            
            {/* Header */}
            <div className="p-6 bg-slate-800/50 border-b border-slate-700 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-indigo-500 rounded-full flex items-center justify-center shadow-lg shadow-indigo-500/20">
                  <span className="text-xl">🤖</span>
                </div>
                <div>
                  <h3 className="text-white font-bold">AI Assistant</h3>
                  <p className="text-indigo-400 text-xs font-medium uppercase tracking-widest">LangGraph Engine</p>
                </div>
              </div>
            </div>

            {/* Messages Area */}
            <div 
              ref={chatRef}
              className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide"
            >
              {messages.length === 0 ? (
                <div className="text-center space-y-4 py-8">
                  <div className="inline-block p-4 bg-slate-800 rounded-3xl mb-2">
                    <p className="text-slate-300 text-sm italic">"Tell me about your meeting..."</p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-xs text-slate-500 uppercase font-bold tracking-widest">Try Saying:</p>
                    <button 
                      onClick={() => setChatInput("Met Dr Smith at Apollo. Discussed Insulin-X. Sentiment was positive.")}
                      className="block w-full text-left text-sm text-slate-400 hover:text-white hover:bg-slate-800 p-3 rounded-2xl transition-colors border border-dashed border-slate-700"
                    >
                      "Met Dr Smith at Apollo..."
                    </button>
                    <button 
                      onClick={() => setChatInput("Actually the hospital was Mayo Clinic and the sentiment was neutral.")}
                      className="block w-full text-left text-sm text-slate-400 hover:text-white hover:bg-slate-800 p-3 rounded-2xl transition-colors border border-dashed border-slate-700"
                    >
                      "Actually the hospital was Mayo..."
                    </button>
                  </div>
                </div>
              ) : (
                messages.map((m, idx) => (
                  <div 
                    key={idx} 
                    className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'} animate-in slide-in-from-bottom-2 duration-300`}
                  >
                    <div 
                      className={`max-w-[85%] p-4 rounded-3xl text-sm leading-relaxed ${
                        m.role === 'user' 
                        ? 'bg-indigo-600 text-white rounded-tr-none shadow-lg shadow-indigo-900/20' 
                        : (m.ui_action ? 'bg-transparent p-0 w-full max-w-full' : 'bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700')
                      }`}
                    >
                      {m.text && <div>{m.text}</div>}
                      
                      {m.ui_action === 'show_search_results' && m.data && m.data.results && (
                        <div className="flex flex-col gap-3 mt-2 w-full">
                          {m.data.results.map((res, i) => (
                            <div key={i} className="bg-slate-800 border border-slate-700 rounded-2xl p-4 shadow-md w-full">
                              <div className="flex justify-between items-start mb-2">
                                <div>
                                  <h4 className="text-white font-bold text-base">{res.doctor_name || 'Unknown Doctor'}</h4>
                                  <p className="text-indigo-300 text-xs">{res.hospital}</p>
                                </div>
                                <span className="bg-slate-700 text-slate-300 text-[10px] px-2 py-1 rounded-full">{res.date}</span>
                              </div>
                              <p className="text-slate-400 text-sm line-clamp-2">{res.notes}</p>
                              {res.sentiment && (
                                <div className="mt-2 text-xs">
                                  <span className={`px-2 py-1 rounded-md ${res.sentiment === 'positive' ? 'bg-emerald-500/20 text-emerald-400' : res.sentiment === 'negative' ? 'bg-red-500/20 text-red-400' : 'bg-slate-600/50 text-slate-300'}`}>
                                    {res.sentiment}
                                  </span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {m.ui_action === 'show_followup_cards' && m.data && m.data.results && (
                        <div className="flex flex-col gap-3 mt-2 w-full">
                          <h4 className="text-indigo-400 font-semibold mb-1 text-xs uppercase tracking-wider">Priority Follow-ups</h4>
                          {m.data.results.map((res, i) => (
                            <div key={i} className="bg-slate-800/80 border-l-4 border-l-amber-500 rounded-r-2xl p-4 shadow-md w-full">
                              <div className="flex justify-between">
                                <h4 className="text-white font-bold text-sm">{res.doctor_name}</h4>
                                <span className="text-slate-500 text-[10px]">{res.date}</span>
                              </div>
                              <p className="text-slate-400 text-xs mb-2">{res.hospital}</p>
                              <div className="bg-amber-500/10 text-amber-200 text-sm p-2 rounded-lg border border-amber-500/20">
                                {res.action}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {m.ui_action === 'show_summary' && m.data && m.data.summary && (
                        <div className="bg-gradient-to-br from-indigo-900/50 to-slate-800 border border-indigo-500/30 rounded-2xl p-5 shadow-lg mt-2 w-full">
                          <div className="flex items-center gap-2 mb-3 border-b border-indigo-500/20 pb-2">
                            <span className="text-indigo-400">📊</span>
                            <h4 className="text-white font-bold">Meeting Summary</h4>
                            <span className="ml-auto text-[10px] bg-indigo-500/20 text-indigo-300 px-2 py-1 rounded-full uppercase tracking-wider">Gemma2-9b-it</span>
                          </div>
                          <p className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">
                            {m.data.summary}
                          </p>
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-500 mt-2 mx-2 font-medium">
                      {m.role === 'user' ? 'You' : 'AI Assistant'}
                    </span>
                  </div>
                ))
              )}
              {sending && (
                <div className="flex items-center gap-2 text-slate-500 text-xs italic p-2">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></span>
                  </div>
                  <span>Thinking...</span>
                </div>
              )}
            </div>

            {/* Input Area */}
            <div className="p-6 bg-slate-800/30 border-t border-slate-800 backdrop-blur-sm">
              <div className="relative group">
                <textarea
                  value={chatInput}
                  onChange={e => setChatInput(e.target.value)}
                  onKeyDown={onChatKeyDown}
                  rows={2}
                  placeholder="Describe interaction..."
                  className="w-full bg-slate-900 border border-slate-700 rounded-3xl p-4 pr-14 text-sm text-white placeholder-slate-500 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all resize-none"
                />
                <button
                  onClick={sendChat}
                  disabled={sending || !chatInput.trim()}
                  className="absolute right-2 bottom-2 p-3 bg-indigo-500 text-white rounded-2xl hover:bg-indigo-400 disabled:opacity-50 disabled:grayscale transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                  </svg>
                </button>
              </div>
              <p className="text-[10px] text-slate-600 text-center mt-3 font-medium uppercase tracking-widest">Powered by Groq + LangGraph</p>
            </div>
          </div>
        </aside>

      </div>
    </div>
  );
}
