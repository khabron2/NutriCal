
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { analyzeFoodImage } from './services/geminiService';
import { AnalysisState, SavedMeal, DailyLog } from './types';
import NutrientChart from './components/NutrientChart';

// Generador de ID con fallback por si crypto.randomUUID no está disponible
const generateId = () => {
  try {
    return crypto.randomUUID();
  } catch (e) {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  }
};

const App: React.FC = () => {
  const [state, setState] = useState<AnalysisState>({
    loading: false,
    result: null,
    error: null,
    image: null,
    history: [],
    dailyLogs: [],
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Cargar datos al iniciar
  useEffect(() => {
    const savedHistory = localStorage.getItem('nutrisnap_history');
    const savedLogs = localStorage.getItem('nutrisnap_daily_logs');
    
    setState(prev => ({
      ...prev,
      history: savedHistory ? JSON.parse(savedHistory) : [],
      dailyLogs: savedLogs ? JSON.parse(savedLogs) : [],
    }));
  }, []);

  // Guardar datos cuando cambien
  useEffect(() => {
    localStorage.setItem('nutrisnap_history', JSON.stringify(state.history));
  }, [state.history]);

  useEffect(() => {
    localStorage.setItem('nutrisnap_daily_logs', JSON.stringify(state.dailyLogs));
  }, [state.dailyLogs]);

  // Calcular calorías de hoy
  const dailyStats = useMemo(() => {
    const todayStr = new Date().toDateString();
    const todayMeals = state.history.filter(meal => 
      new Date(meal.timestamp).toDateString() === todayStr
    );
    
    return {
      totalCalories: todayMeals.reduce((sum, meal) => sum + meal.analysis.totalCalories, 0),
      count: todayMeals.length,
      meals: todayMeals
    };
  }, [state.history]);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setState(prev => ({ ...prev, image: base64String, error: null, result: null }));
        processAnalysis(base64String);
      };
      reader.readAsDataURL(file);
    }
  };

  const processAnalysis = async (image: string) => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    try {
      const result = await analyzeFoodImage(image);
      
      const newSavedMeal: SavedMeal = {
        id: generateId(),
        timestamp: Date.now(),
        image: image,
        analysis: result,
      };

      setState(prev => ({ 
        ...prev, 
        loading: false, 
        result,
        history: [newSavedMeal, ...prev.history].slice(0, 100) 
      }));
    } catch (err: any) {
      setState(prev => ({ 
        ...prev, 
        loading: false, 
        error: err.message || "Error al analizar la imagen." 
      }));
    }
  };

  const resetAnalysis = () => {
    setState(prev => ({
      ...prev,
      loading: false,
      result: null,
      error: null,
      image: null,
    }));
    if (fileInputRef.current) fileInputRef.current.value = '';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Función corregida para archivar y reiniciar
  const archiveAndResetDay = () => {
    // Si no hay nada hoy, pero hay algo en el historial de otros días, igual permitimos limpiar
    const hasTodayContent = dailyStats.count > 0;
    
    if (!hasTodayContent && state.history.length === 0) {
      alert("No hay actividad para archivar.");
      return;
    }

    const message = hasTodayContent 
      ? `¿Finalizar el día con ${dailyStats.totalCalories} kcal? Se guardará el total en el calendario y se borrará el historial de fotos.`
      : `¿Quieres borrar el historial de comidas recientes?`;

    if (window.confirm(message)) {
      const today = new Date();
      
      setState(prev => {
        const newState = { ...prev };
        
        // Solo guardamos log si hubo consumo hoy
        if (hasTodayContent) {
          const newLog: DailyLog = {
            id: generateId(),
            date: today.toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }),
            calories: dailyStats.totalCalories
          };
          newState.dailyLogs = [newLog, ...prev.dailyLogs].slice(0, 30);
        }

        // Borrar TODO el historial de fotos (comidas recientes) como se pidió
        newState.history = [];
        newState.result = null;
        newState.image = null;
        
        return newState;
      });
      
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const deleteHistoryItem = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setState(prev => ({
      ...prev,
      history: prev.history.filter(item => item.id !== id)
    }));
  };

  const deleteLog = (id: string) => {
    setState(prev => ({
      ...prev,
      dailyLogs: prev.dailyLogs.filter(log => log.id !== id)
    }));
  };

  const loadFromHistory = (meal: SavedMeal) => {
    setState(prev => ({
      ...prev,
      image: meal.image,
      result: meal.analysis,
      error: null
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 pb-20">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20 shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-3 flex justify-between items-center">
          <button 
            onClick={resetAnalysis}
            className="flex items-center space-x-2 hover:opacity-80 transition-opacity focus:outline-none"
          >
            <div className="bg-emerald-500 p-2 rounded-xl">
              <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
            </div>
            <h1 className="text-lg font-bold tracking-tight text-slate-800 hidden sm:block">NutriSnap <span className="text-emerald-500">AI</span></h1>
          </button>
          
          <div className="flex items-center space-x-3">
            {state.image && (
              <button 
                onClick={resetAnalysis}
                className="text-xs font-bold text-slate-500 hover:text-emerald-600 flex items-center bg-slate-100 px-3 py-1.5 rounded-full transition-colors border border-slate-200"
              >
                <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                INICIO
              </button>
            )}
            <div className="flex items-center bg-emerald-50 px-3 py-1.5 rounded-full border border-emerald-100">
               <span className="text-[10px] font-black text-emerald-600 mr-2 uppercase">Hoy:</span>
               <span className="text-sm font-black text-emerald-700">{dailyStats.totalCalories} <span className="text-[10px]">kcal</span></span>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section / Resumen Diario */}
      <div className="bg-emerald-600 text-white pt-8 pb-12 px-4 shadow-inner relative overflow-hidden">
        {/* Decoración fondo */}
        <div className="absolute top-0 right-0 -mr-20 -mt-20 w-64 h-64 bg-emerald-500 rounded-full mix-blend-multiply filter blur-3xl opacity-50"></div>
        <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-64 h-64 bg-emerald-400 rounded-full mix-blend-multiply filter blur-3xl opacity-50"></div>

        <div className="max-w-4xl mx-auto text-center space-y-2 relative z-10">
          <p className="text-emerald-100 text-xs font-bold uppercase tracking-widest">Consumo del día</p>
          <h2 className="text-6xl font-black tabular-nums tracking-tighter">{dailyStats.totalCalories}</h2>
          <p className="text-emerald-100 text-sm font-medium">Kilocalorías registradas hoy</p>
          
          {(dailyStats.count > 0 || state.history.length > 0) && (
            <button 
              onClick={archiveAndResetDay}
              className="mt-6 text-[10px] font-black bg-white text-emerald-700 hover:bg-emerald-50 px-6 py-2.5 rounded-full shadow-xl transition-all active:scale-95 flex items-center mx-auto space-x-2 border-2 border-transparent hover:border-emerald-200"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
              </svg>
              <span>ARCHIVAR Y REINICIAR DÍA</span>
            </button>
          )}
        </div>
      </div>

      <main className="max-w-4xl mx-auto px-4 -mt-6 space-y-10 relative z-10">
        {!state.image ? (
          <div className="flex flex-col items-center justify-center space-y-6 py-16 bg-white rounded-3xl border-2 border-dashed border-slate-300 shadow-xl transition-all hover:border-emerald-400 group">
            <div className="p-6 bg-emerald-50 rounded-full group-hover:scale-110 transition-transform">
              <svg className="w-16 h-16 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
              </svg>
            </div>
            <div className="text-center px-6">
              <h2 className="text-2xl font-bold text-slate-800">¿Qué has comido?</h2>
              <p className="text-slate-500 mt-2">Analiza tu plato y lleva el control diario.</p>
            </div>
            <label className="cursor-pointer bg-slate-900 hover:bg-black text-white px-8 py-4 rounded-2xl font-bold shadow-2xl transition-all active:scale-95 flex items-center space-x-3">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
              </svg>
              <span>CAPTURAR PLATO</span>
              <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} ref={fileInputRef} />
            </label>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in zoom-in-95 duration-300">
            <div className="space-y-4">
              <div className="relative rounded-3xl overflow-hidden shadow-2xl aspect-square bg-slate-200 ring-4 ring-white">
                <img src={state.image} alt="Comida" className="w-full h-full object-cover" />
                {state.loading && (
                  <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm flex flex-col items-center justify-center text-white p-6">
                    <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mb-4"></div>
                    <p className="font-bold tracking-tight">IA Analizando...</p>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-4">
              {state.result && (
                <div className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 h-full flex flex-col">
                  <div className="flex justify-between items-center mb-6">
                    <div>
                      <h3 className="text-3xl font-black text-slate-800 tracking-tight">{state.result.totalCalories} <span className="text-sm font-normal text-slate-400">kcal</span></h3>
                      <p className="text-[10px] text-emerald-500 font-black uppercase mt-1 tracking-widest">Nutrición Estimada</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Salud</p>
                      <span className={`px-3 py-1.5 rounded-xl text-sm font-black ${state.result.healthScore > 70 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                        {state.result.healthScore}/100
                      </span>
                    </div>
                  </div>
                  
                  <div className="flex-1 min-h-[220px]">
                    <NutrientChart 
                      protein={state.result.overallMacros.protein} 
                      carbs={state.result.overallMacros.carbs} 
                      fat={state.result.overallMacros.fat} 
                    />
                  </div>

                  <div className="mt-6 pt-6 border-t border-slate-100 bg-slate-50 -mx-6 -mb-6 p-6 rounded-b-3xl">
                    <div className="flex items-center space-x-2 mb-2">
                       <svg className="w-4 h-4 text-emerald-500" fill="currentColor" viewBox="0 0 20 20"><path d="M11 3a1 1 0 10-2 0v1a1 1 0 102 0V3zM15.657 5.757a1 1 0 00-1.414-1.414l-.707.707a1 1 0 001.414 1.414l.707-.707zM18 10a1 1 0 01-1 1h-1a1 1 0 110-2h1a1 1 0 011 1zM5.05 6.464A1 1 0 106.464 5.05l-.707-.707a1 1 0 00-1.414 1.414l.707.707zM5 10a1 1 0 01-1 1H3a1 1 0 110-2h1a1 1 0 011 1zM8 16v-1h4v1a2 2 0 11-4 0zM12 14c.015-.34.208-.646.477-.859a4 4 0 10-4.954 0c.27.213.462.519.477.859h4z"></path></svg>
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-tighter">Consejo</p>
                    </div>
                    <p className="text-sm text-slate-600 leading-snug font-medium italic">"{state.result.advice}"</p>
                  </div>
                </div>
              )}
              {state.error && (
                <div className="bg-red-50 border border-red-100 p-6 rounded-3xl text-red-600 text-sm font-bold">
                  {state.error}
                  <button onClick={resetAnalysis} className="block mt-2 text-red-400 hover:text-red-700 underline text-xs">Volver a intentar</button>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Historial de Comidas Recientes */}
          <div className="lg:col-span-2 space-y-6">
            <div className="flex justify-between items-end px-1">
              <h3 className="text-xl font-black text-slate-800">Comidas de Hoy</h3>
              <p className="text-xs font-bold text-slate-400 uppercase">{dailyStats.count} fotos</p>
            </div>
            
            {state.history.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {state.history.map((meal) => (
                  <div 
                    key={meal.id} 
                    onClick={() => loadFromHistory(meal)}
                    className="group relative bg-white rounded-2xl overflow-hidden shadow-sm border border-slate-200 cursor-pointer hover:shadow-xl transition-all"
                  >
                    <div className="aspect-square overflow-hidden relative">
                      <img src={meal.image} alt="Historial" className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                      <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                         <span className="text-white text-xs font-bold">VER DETALLE</span>
                      </div>
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-black text-slate-800 leading-none">{meal.analysis.totalCalories} kcal</p>
                      <p className="text-[9px] text-slate-400 mt-1.5 uppercase font-bold tracking-wide">
                        {new Date(meal.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                      </p>
                    </div>
                    <button 
                      onClick={(e) => deleteHistoryItem(meal.id, e)}
                      className="absolute top-2 right-2 p-1.5 bg-white/90 rounded-full text-red-500 opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-red-500 hover:text-white"
                    >
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-slate-100 rounded-3xl p-10 text-center border border-slate-200 border-dashed">
                <p className="text-slate-400 font-bold text-sm">No hay platos registrados hoy.</p>
              </div>
            )}
          </div>

          {/* Calendario / Registro Diario */}
          <div className="space-y-6">
            <h3 className="text-xl font-black text-slate-800 px-1">Log de Consumo</h3>
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
              {state.dailyLogs.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {state.dailyLogs.map((log) => (
                    <div key={log.id} className="p-4 flex justify-between items-center hover:bg-slate-50 transition-colors group">
                      <div className="flex items-center space-x-3">
                        <div className="bg-emerald-50 p-2.5 rounded-xl text-emerald-500 transition-colors">
                          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-tight">{log.date}</p>
                          <p className="text-sm font-black text-slate-800">{log.calories} <span className="text-[10px] text-slate-400 uppercase font-bold">kcal</span></p>
                        </div>
                      </div>
                      <button 
                        onClick={() => deleteLog(log.id)}
                        className="p-2 text-slate-300 hover:text-red-500 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="p-8 text-center">
                  <p className="text-xs font-bold text-slate-400 uppercase leading-relaxed">Tu historial diario aparecerá aquí al archivar.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      
      {/* Botón Flotante */}
      {state.image && !state.loading && (
        <div className="fixed bottom-8 right-8 z-30">
          <label className="flex items-center justify-center w-14 h-14 bg-slate-900 text-white rounded-2xl shadow-2xl active:scale-90 transition-transform cursor-pointer hover:bg-emerald-600 ring-4 ring-white">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
            </svg>
            <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
          </label>
        </div>
      )}
    </div>
  );
};

export default App;
