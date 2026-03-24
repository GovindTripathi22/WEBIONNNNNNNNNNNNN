'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Plus, 
  ShoppingBag, 
  ChevronRight,
  Zap,
  Smartphone,
  Video
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

export default function LiveShoppingPage() {
  const router = useRouter();
  const [sessionId, setSessionId] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreateSession = async () => {
    setIsCreating(true);
    try {
      const res = await fetch('/api/live/create', { 
        method: 'POST', 
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sellerId: 'seller_' + Math.floor(Math.random() * 10000) })
      });
      if (res.ok) {
        const data = await res.json();
        router.push(`/live/${data.id}/sender`);
      }
    } catch (err) { toast.error('Creation Failed'); } 
    finally { setIsCreating(false); }
  };

  const handleJoinSession = () => {
    if (!sessionId.trim()) return toast.error('Enter Showroom ID');
    router.push(`/live/${sessionId}/receiver`);
  };

  return (
    <div className="min-h-screen bg-[#FDFDFF] selection:bg-blue-50 flex flex-col items-center justify-center p-8 overflow-hidden font-sans">
      <div className="absolute top-0 inset-x-0 h-[600px] bg-gradient-to-b from-blue-50/20 to-transparent -z-10" />

      <div className="w-full max-w-5xl space-y-24 animate-in fade-in slide-in-from-bottom-12 duration-1000">
        
        {/* Minimal Hero */}
        <div className="text-center space-y-8">
           <div className="inline-flex items-center gap-3 px-6 py-2 bg-white rounded-full border border-slate-100 shadow-sm animate-bounce">
              <Zap className="h-4 w-4 text-blue-500 fill-blue-500" />
              <span className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-900">Live Showroom v2</span>
           </div>
           <h1 className="text-7xl md:text-9xl font-black text-slate-900 tracking-tighter italic leading-none">
              Immersive <br/>
              <span className="text-blue-600">Sync.</span>
           </h1>
           <p className="text-slate-400 max-w-xs mx-auto text-[11px] font-bold uppercase tracking-[0.2em] leading-relaxed">
              Dual-Camera Handoff for <br/> AR Fashion Showcase
           </p>
        </div>

        {/* Essential Action Plate */}
        <div className="grid md:grid-cols-2 gap-8 items-stretch">
           
           {/* Host Card */}
           <Card className="glass-premium p-12 rounded-[4rem] border-none group hover:scale-[1.02] transition-all duration-500 premium-shadow flex flex-col justify-between min-h-[400px]">
              <div className="space-y-12">
                 <div className="flex justify-between items-start">
                    <div className="h-14 w-14 bg-slate-900 rounded-[1.5rem] flex items-center justify-center shadow-2xl group-hover:rotate-6 transition-transform">
                       <Plus className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex gap-2">
                       <div className="h-8 w-8 rounded-full bg-white border border-slate-100 flex items-center justify-center shadow-sm"><Smartphone className="h-3.5 w-3.5 text-slate-400" /></div>
                       <div className="h-8 w-8 rounded-full bg-white border border-slate-100 flex items-center justify-center shadow-sm"><Video className="h-3.5 w-3.5 text-slate-400" /></div>
                    </div>
                 </div>
                 <div className="space-y-4">
                    <h3 className="text-3xl font-black text-slate-900 leading-none italic">Host Room</h3>
                    <p className="text-slate-400 text-xs font-medium leading-relaxed">Setup dual-camera DroidCam + Webcam showroom and push garments instantly.</p>
                 </div>
              </div>
              <Button 
                onClick={handleCreateSession}
                disabled={isCreating}
                className="w-full h-16 rounded-[1.5rem] bg-blue-600 text-white font-black text-xs uppercase tracking-widest shadow-2xl shadow-blue-600/20 hover:bg-blue-700"
              >
                 START SHOWROOM <ChevronRight className="h-4 w-4 ml-2" />
              </Button>
           </Card>

           {/* Join Card */}
           <Card className="glass-premium p-12 rounded-[4rem] border-none group hover:scale-[1.02] transition-all duration-500 premium-shadow flex flex-col justify-between min-h-[400px]">
              <div className="space-y-12">
                 <div className="h-14 w-14 bg-white border border-slate-100 rounded-[1.5rem] flex items-center justify-center shadow-sm group-hover:-rotate-6 transition-transform">
                    <ShoppingBag className="h-6 w-6 text-slate-900" />
                 </div>
                 <div className="space-y-4">
                    <h3 className="text-3xl font-black text-slate-900 leading-none italic">Join Collection</h3>
                    <p className="text-slate-400 text-xs font-medium leading-relaxed">Access real-time AR try-ons curated by an active showroom host.</p>
                 </div>
              </div>
              <div className="space-y-4">
                 <div className="flex bg-white rounded-2xl border border-slate-100 p-1.5 shadow-inner">
                    <Input 
                      placeholder="Showroom ID"
                      value={sessionId}
                      onChange={(e) => setSessionId(e.target.value)}
                      className="bg-transparent border-none focus-visible:ring-0 text-xs font-black uppercase tracking-widest pl-4"
                    />
                    <Button 
                      onClick={handleJoinSession}
                      className="h-12 px-6 rounded-xl bg-slate-900 text-white font-black text-[10px] uppercase tracking-widest shadow-lg"
                    >
                       JOIN
                    </Button>
                 </div>
              </div>
           </Card>

        </div>

        {/* Identity Footer */}
        <div className="flex flex-col items-center gap-12 pt-12">
           <div className="h-px w-24 bg-slate-100" />
           <p className="text-[9px] font-black text-slate-300 uppercase tracking-[1em] text-center">Optimized High-Fidelity AR Sync</p>
        </div>
      </div>

      <style jsx global>{`
        .glass-premium {
          background: rgba(255, 255, 255, 0.4);
          backdrop-filter: blur(25px);
          -webkit-backdrop-filter: blur(25px);
        }
        .premium-shadow {
           shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)]
        }
      `}</style>
    </div>
  );
}
