import { useState, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { auth, signInAsGuest, logout } from './lib/firebase';
import { agendaService } from './services/agendaService';
import { AgendaEvent } from './types';
import { Calendar, Plus, LogOut, ChevronLeft, ChevronRight, Clock, MapPin, Tag, Trash2, Edit2, Check, X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn, formatDate, formatTime } from './lib/utils';
import { format, addMonths, subMonths, startOfMonth, endOfMonth, startOfWeek, endOfWeek, isSameMonth, isSameDay, addDays } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Timestamp } from 'firebase/firestore';

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [events, setEvents] = useState<AgendaEvent[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<AgendaEvent | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
      if (u) {
        agendaService.syncUserProfile(u);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (user) {
      const unsubscribe = agendaService.subscribeToEvents(user.uid, (evs) => {
        setEvents(evs);
      });
      return () => unsubscribe();
    } else {
      setEvents([]);
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-brand-bg p-4 font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-12 border border-brand-border shadow-2xl max-w-md w-full text-center relative overflow-hidden"
        >
          <div className="absolute -top-10 -left-10 text-[200px] font-serif font-black opacity-5 text-brand-text select-none">
            {format(new Date(), "d")}
          </div>
          <h1 className="text-4xl font-serif font-black text-brand-text mb-4 mt-8 relative z-10 transition-all">Minha<br/>Agenda</h1>
          <p className="text-brand-text-muted mb-10 text-sm tracking-wide leading-relaxed relative z-10 uppercase font-medium">Seus planos salvos de forma privada e segura.</p>
          <button
            onClick={signInAsGuest}
            className="w-full py-4 px-6 bg-brand-text text-white rounded-full font-bold flex items-center justify-center gap-3 hover:bg-neutral-800 transition-all shadow-xl shadow-neutral-200 active:scale-95 relative z-10"
          >
            Começar Agora
          </button>
        </motion.div>
      </div>
    );
  }

  const renderHeader = () => {
    return (
      <header className="flex items-center justify-between mb-10">
        <div className="flex flex-col">
          <div className="text-sm font-bold uppercase tracking-[0.3em] text-brand-text mb-1">
            {format(selectedDate, "eeee", { locale: ptBR })}
          </div>
          <div className="text-xs text-brand-text-muted font-medium uppercase tracking-widest">
            {format(selectedDate, "dd 'de' MMMM", { locale: ptBR })}
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex gap-2">
            <button onClick={() => setSelectedDate(subMonths(selectedDate, 1))} className="w-10 h-10 border border-brand-border rounded-full flex items-center justify-center hover:bg-brand-text hover:text-white transition-all">
              <ChevronLeft size={18} />
            </button>
            <button onClick={() => setSelectedDate(addMonths(selectedDate, 1))} className="w-10 h-10 border border-brand-border rounded-full flex items-center justify-center hover:bg-brand-text hover:text-white transition-all">
              <ChevronRight size={18} />
            </button>
          </div>
          <div className="h-10 w-px bg-brand-border-muted mx-2"></div>
          <button 
            onClick={logout}
            className="flex items-center gap-3 hover:opacity-70 transition-opacity"
          >
            <div className="w-8 h-8 rounded-full border border-brand-border shadow-sm bg-neutral-100 flex items-center justify-center text-[10px] font-bold text-brand-text">
              {user.isAnonymous ? 'VIS' : user.displayName?.charAt(0)}
            </div>
            <LogOut size={16} className="text-brand-text-muted" />
          </button>
        </div>
      </header>
    );
  };

  const renderCells = () => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart);
    const endDate = endOfWeek(monthEnd);

    const rows = [];
    let days = [];
    let day = startDate;

    const eventCountMap = events.reduce((acc, event) => {
      const dateKey = format(event.start.toDate ? event.start.toDate() : new Date(event.start), 'yyyy-MM-dd');
      acc[dateKey] = (acc[dateKey] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    while (day <= endDate) {
      for (let i = 0; i < 7; i++) {
        const formattedDate = format(day, "yyyy-MM-dd");
        const count = eventCountMap[formattedDate] || 0;
        const isCurrentDay = isSameDay(day, new Date());
        const isSelected = isSameDay(day, selectedDate);
        const isCurrentMonth = isSameMonth(day, monthStart);

        days.push(
          <div
            key={day.toString()}
            className={cn(
              "relative min-h-[90px] p-2 border-r border-b border-brand-border-muted transition-all cursor-pointer group flex flex-col",
              !isCurrentMonth ? "bg-brand-bg/30 text-brand-text-muted/30" : "bg-white text-brand-text hover:bg-brand-bg/20",
              isSelected && "bg-brand-bg ring-1 ring-brand-text ring-inset z-10"
            )}
            onClick={() => setSelectedDate(day)}
          >
            <div className="flex justify-between items-start">
              <span className={cn(
                "text-xs font-bold tracking-tighter",
                isCurrentDay && "text-brand-text underline decoration-2 underline-offset-4",
                isSelected && "text-brand-text"
              )}>
                {format(day, "d")}
              </span>
              {count > 0 && (
                <span className="text-[9px] font-black text-brand-text opacity-30 mt-0.5">
                  {count}
                </span>
              )}
            </div>
            
            <div className="mt-auto space-y-0.5 pb-1">
              {events
                .filter(ev => isSameDay(ev.start.toDate ? ev.start.toDate() : new Date(ev.start), day))
                .slice(0, 1)
                .map((ev, idx) => (
                  <div 
                    key={ev.id || idx} 
                    className="text-[9px] uppercase tracking-widest font-black truncate max-w-full overflow-hidden"
                  >
                    {ev.title}
                  </div>
                ))}
            </div>
          </div>
        );
        day = addDays(day, 1);
      }
      rows.push(
        <div className="grid grid-cols-7" key={day.toString()}>
          {days}
        </div>
      );
      days = [];
    }
    return <div className="border-l border-t border-brand-border-muted">{rows}</div>;
  };

  const selectedDateEvents = events.filter(ev => isSameDay(ev.start.toDate ? ev.start.toDate() : new Date(ev.start), selectedDate));

  return (
    <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4 sm:p-8 font-sans">
      <div className="bg-white w-full max-w-6xl aspect-[1.5/1] min-h-[700px] border border-brand-border shadow-[0_40px_100px_rgba(0,0,0,0.05)] grid grid-cols-1 md:grid-cols-[400px_1fr] relative overflow-hidden">
        
        {/* Sidebar */}
        <aside className="p-10 md:p-14 border-r border-brand-border-muted flex flex-col justify-between relative bg-white">
          <div className="relative">
            <motion.div 
              key={format(selectedDate, "d")} 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-[200px] font-serif font-black leading-[0.8] tracking-[-0.05em] text-brand-text select-none"
            >
              {format(selectedDate, "d")}
            </motion.div>
            <div className="absolute top-4 right-0 [writing-mode:vertical-rl] rotate-180 uppercase tracking-[0.4em] text-[10px] font-bold text-brand-text-muted">
              {format(selectedDate, "MMMM", { locale: ptBR })} &bull; {format(selectedDate, "yyyy")}
            </div>
          </div>

          <div className="z-10 mt-auto">
            <h2 className="text-2xl font-light leading-snug text-brand-text mb-8">
              Você tem <br/>
              <span className="font-serif italic font-bold">{selectedDateEvents.length} eventos</span> hoje.
            </h2>
            
            <div className="flex gap-8">
              <div className="flex flex-col">
                <span className="text-2xl font-serif italic font-bold text-brand-text">{events.length}</span>
                <span className="text-[9px] uppercase tracking-widest font-black text-brand-text-muted mt-1">Total</span>
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-serif italic font-bold text-brand-text">{selectedDateEvents.filter(e => e.allDay).length}</span>
                <span className="text-[9px] uppercase tracking-widest font-black text-brand-text-muted mt-1">Dia Todo</span>
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-serif italic font-bold text-brand-text">0{selectedDateEvents.length > 0 ? 1 : 0}</span>
                <span className="text-[9px] uppercase tracking-widest font-black text-brand-text-muted mt-1">Notas</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="p-10 md:p-14 flex flex-col relative overflow-hidden bg-white">
          {renderHeader()}
          
          <div className="flex-1 overflow-y-auto pr-4 -mr-4 custom-scrollbar">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xs font-black uppercase tracking-[0.2em] text-brand-text-muted">Cronograma</h3>
              <button 
                onClick={() => {
                  setEditingEvent(null);
                  setIsModalOpen(true);
                }}
                className="w-12 h-12 bg-brand-text text-white rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-xl shadow-brand-text/10"
              >
                <Plus size={24} />
              </button>
            </div>

            <div className="space-y-0">
              {selectedDateEvents.length === 0 ? (
                <div className="py-20 text-center">
                  <p className="text-brand-text-muted italic serif font-serif text-lg">Nenhum plano para hoje ainda.</p>
                </div>
              ) : (
                selectedDateEvents.map((event) => (
                  <motion.div
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    key={event.id}
                    className="grid grid-cols-[80px_1fr] py-6 border-b border-brand-border-muted group hover:bg-neutral-50/50 transition-colors px-2 -mx-2 rounded-lg"
                  >
                    <div className="font-mono text-[11px] text-brand-text-muted pt-1">
                      {event.allDay ? 'DIA TODO' : formatTime(event.start.toDate ? event.start.toDate() : event.start)}
                    </div>
                    <div className="relative">
                      <div className="flex justify-between items-start mb-2">
                        <h4 className="text-xl font-medium text-brand-text">
                          {event.title}
                        </h4>
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                          <button onClick={() => { setEditingEvent(event); setIsModalOpen(true); }} className="hover:text-brand-text text-brand-text-muted transition-colors"><Edit2 size={14}/></button>
                          <button onClick={() => agendaService.deleteEvent(event.id!)} className="hover:text-red-500 text-brand-text-muted transition-colors"><Trash2 size={14}/></button>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {event.category && (
                          <span className="text-[9px] font-black uppercase tracking-widest bg-brand-text text-white px-2 py-1 rounded">
                            {event.category}
                          </span>
                        )}
                        <span className="text-xs text-brand-text-muted italic">
                          {event.description || 'Sem descrição adicional'}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>

            {/* Quick view of the Month below the Agenda */}
            <div className="mt-16 pb-8">
               <div className="flex items-center justify-between mb-6">
                <h3 className="text-xs font-black uppercase tracking-[0.2em] text-brand-text-muted">Vista Mensal</h3>
                <div className="flex items-center gap-2">
                   <button onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="p-1 hover:bg-neutral-100 rounded text-brand-text-muted"><ChevronLeft size={16}/></button>
                   <span className="text-[10px] font-bold uppercase tracking-widest text-brand-text">{format(currentMonth, "MMMM yy", { locale: ptBR })}</span>
                   <button onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="p-1 hover:bg-neutral-100 rounded text-brand-text-muted"><ChevronRight size={16}/></button>
                </div>
              </div>
              <div className="grid grid-cols-7 border-b border-brand-border-muted pb-2 mb-2">
                {['D','S','T','Q','Q','S','S'].map(d => (
                  <div key={d} className="text-center text-[9px] font-black text-brand-text-muted opacity-50 uppercase">{d}</div>
                ))}
              </div>
              <div className="max-w-md mx-auto">
                {renderCells()}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Event Modal - Updated styling */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-brand-text/30 backdrop-blur-md"
              onClick={() => setIsModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 50 }}
              className="relative w-full max-w-lg bg-white border border-brand-border shadow-2xl p-10 font-sans"
            >
              <form 
                onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  const title = formData.get('title') as string;
                  const description = formData.get('description') as string;
                  const category = formData.get('category') as string;
                  const color = formData.get('color') as string;
                  const allDay = formData.get('allDay') === 'on';
                  const startTime = formData.get('startTime') as string;
                  const endTime = formData.get('endTime') as string;

                  const start = new Date(selectedDate);
                  if (startTime) {
                    const [h, m] = startTime.split(':');
                    start.setHours(parseInt(h), parseInt(m));
                  }

                  const end = new Date(selectedDate);
                  if (endTime) {
                    const [h, m] = endTime.split(':');
                    end.setHours(parseInt(h), parseInt(m));
                  } else {
                    end.setHours(start.getHours() + 1);
                  }

                  if (editingEvent) {
                    agendaService.updateEvent(editingEvent.id!, {
                      title, description, category, color, allDay, 
                      start: Timestamp.fromDate(start), 
                      end: Timestamp.fromDate(end)
                    });
                  } else {
                    agendaService.createEvent({
                      title, description, category, color, allDay,
                      start: Timestamp.fromDate(start),
                      end: Timestamp.fromDate(end)
                    });
                  }
                  setIsModalOpen(false);
                }}
              >
                <div className="flex items-center justify-between mb-10">
                  <h3 className="text-3xl font-serif font-black italic text-brand-text">
                    {editingEvent ? 'Editar' : 'Novos Planos'}
                  </h3>
                  <button type="button" onClick={() => setIsModalOpen(false)} className="w-10 h-10 border border-brand-border rounded-full flex items-center justify-center hover:bg-neutral-50">
                    <X size={20} />
                  </button>
                </div>
                
                <div className="space-y-8">
                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-text-muted mb-3">O que você vai fazer?</label>
                    <input 
                      name="title" 
                      defaultValue={editingEvent?.title} 
                      required 
                      className="w-full text-2xl font-medium bg-transparent border-b border-brand-border pb-3 outline-none focus:border-brand-text transition-colors placeholder:opacity-30"
                      placeholder="Título do evento"
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-10">
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-text-muted mb-3">Início</label>
                      <input 
                        type="time" 
                        name="startTime" 
                        defaultValue={editingEvent ? formatTime(editingEvent.start.toDate ? editingEvent.start.toDate() : editingEvent.start) : "09:00"} 
                        className="w-full bg-transparent border-b border-brand-border pb-2 outline-none focus:border-brand-text transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-text-muted mb-3">Término</label>
                      <input 
                        type="time" 
                        name="endTime" 
                        defaultValue={editingEvent ? formatTime(editingEvent.end.toDate ? editingEvent.end.toDate() : editingEvent.end) : "10:00"} 
                        className="w-full bg-transparent border-b border-brand-border pb-2 outline-none focus:border-brand-text transition-colors"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-text-muted mb-3">Contexto</label>
                    <textarea 
                      name="description" 
                      defaultValue={editingEvent?.description} 
                      rows={2}
                      className="w-full bg-transparent border-b border-brand-border pb-2 outline-none focus:border-brand-text transition-colors resize-none placeholder:opacity-30"
                      placeholder="Escreva algo sobre isso..."
                    />
                  </div>

                  <div className="flex items-center gap-10 pt-4">
                    <div className="flex-1">
                      <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-brand-text-muted mb-3">Categoria</label>
                      <div className="relative">
                        <select 
                          name="category" 
                          defaultValue={editingEvent?.category || "Trabalho"}
                          className="w-full bg-transparent border-b border-brand-border pb-2 outline-none focus:border-brand-text transition-colors appearance-none cursor-pointer uppercase font-bold tracking-widest text-xs"
                        >
                          <option>Trabalho</option>
                          <option>Pessoal</option>
                          <option>Estudos</option>
                          <option>Saúde</option>
                        </select>
                         <ChevronRight size={14} className="absolute right-0 top-1 rotate-90 opacity-40" />
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <input 
                        type="checkbox" 
                        name="allDay" 
                        id="allDay" 
                        defaultChecked={editingEvent?.allDay}
                        className="w-5 h-5 border border-brand-border rounded cursor-pointer accent-brand-text" 
                      />
                      <label htmlFor="allDay" className="text-[10px] font-black uppercase tracking-widest text-brand-text">Dia todo</label>
                    </div>
                  </div>
                </div>

                <div className="flex gap-4 mt-12">
                   <button 
                    type="submit"
                    className="flex-1 py-4 bg-brand-text text-white font-bold uppercase tracking-widest text-xs hover:bg-neutral-800 transition-all rounded-full shadow-xl shadow-brand-text/10"
                  >
                    Confirmar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
