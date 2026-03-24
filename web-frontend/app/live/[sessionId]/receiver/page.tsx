'use client';

import React, { useEffect, useState, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { 
  Sparkles, 
  ShoppingBag, 
  Scan, 
  Heart,
  UserCircle2,
  ChevronRight,
  Zap,
  Maximize2
} from 'lucide-react';
import { toast } from 'sonner';
import { LiveSession, LiveGarment } from '@/lib/types';
import { useTryonStore } from '@/lib/tryon-store';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

export default function ReceiverPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = React.use(params);
  const router = useRouter();
  const [session, setSession] = useState<LiveSession | null>(null);
  const [activeGarment, setActiveGarment] = useState<LiveGarment | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const { setSelectedLiveGarment, setMode, setLiveMode } = useTryonStore();
  const showcaseVideoRef = useRef<HTMLVideoElement>(null);
  const presenterVideoRef = useRef<HTMLVideoElement>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);

  // Socket setup & WebRTC Buyer Logic
  useEffect(() => {
    const socketInstance = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001');
    setSocket(socketInstance);
    socketInstance.emit('join_session', { sessionId });

    // Request stream immediately
    socketInstance.emit('request_stream', { sessionId });

    socketInstance.on('offer', async ({ offer, streamInfo }) => {
      if (peerConnectionRef.current) peerConnectionRef.current.close();
      
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
      });
      peerConnectionRef.current = pc;

      pc.ontrack = (event) => {
        const stream = event.streams[0];
        if (streamInfo && stream.id === streamInfo.showcaseId) {
          if (showcaseVideoRef.current) showcaseVideoRef.current.srcObject = stream;
        } else if (streamInfo && stream.id === streamInfo.presenterId) {
          if (presenterVideoRef.current) presenterVideoRef.current.srcObject = stream;
        } else if (!streamInfo) {
          // Fallback if no streamInfo
          if (showcaseVideoRef.current) showcaseVideoRef.current.srcObject = stream;
        }
      };

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          socketInstance.emit('ice-candidate', { sessionId, candidate: event.candidate });
        }
      };

      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socketInstance.emit('answer', { sessionId, answer });
    });

    socketInstance.on('ice-candidate', async (candidate) => {
      await peerConnectionRef.current?.addIceCandidate(new RTCIceCandidate(candidate));
    });

    socketInstance.on('garment_updated', (garment: any) => {
      setActiveGarment(garment);
      toast.success('Live Showcase Update', { description: `New ${garment.type} just landed.` });
    });
    return () => { socketInstance.disconnect(); };
  }, [sessionId]);

  // Initial Join
  useEffect(() => {
    const fetchSession = async () => {
      try {
        const res = await fetch(`/api/live/${sessionId}`);
        if (res.ok) {
          const data = await res.json();
          setSession(data);
          if (data.activeGarmentId) {
            const active = data.scannedGarments.find((g: any) => g.id === data.activeGarmentId);
            if (active) setActiveGarment(active);
          } else if (data.scannedGarments.length > 0) {
            setActiveGarment(data.scannedGarments[data.scannedGarments.length - 1]);
          }
        }
      } catch (err) { console.error('Join Error:', err); }
    };
    fetchSession();
  }, [sessionId]);

  const startTryOn = () => {
    if (!activeGarment) return;
    setLiveMode(true);
    setSelectedLiveGarment(activeGarment);
    setMode('ar');
    router.push('/try-on');
    toast.success('Entering Augmented Reality...');
  };

  if (!session) return (
    <div className="min-h-screen bg-[#FDFDFF] flex flex-col items-center justify-center">
       <div className="h-6 w-6 border-2 border-blue-500/20 border-t-blue-500 rounded-full animate-spin mb-4" />
       <span className="text-[10px] font-black tracking-widest text-slate-300">CURATING FEED</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FDFDFF] selection:bg-blue-50 flex flex-col items-center">
      {/* Ultra Slim Navigation */}
      <nav className="fixed top-0 inset-x-0 h-16 px-10 flex items-center justify-between z-50 glass-premium border-b border-slate-50/50">
         <div className="flex items-center gap-3">
            <Zap className="h-4 w-4 text-blue-500 fill-blue-500" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-900">Showroom Live</span>
         </div>
         <div className="flex items-center gap-2">
            <UserCircle2 className="h-3.5 w-3.5 text-slate-300" />
            <span className="text-[10px] font-bold text-slate-400">{session.buyers.length} Watching</span>
         </div>
      </nav>

      <main className="w-full max-w-6xl pt-32 pb-20 px-6 flex flex-col items-center animate-in fade-in zoom-in-95 duration-1000">
         
         {/* Layer 1: The Main Gallery (Showcase Cam - mirrored from Host) */}
         <div className="relative w-full aspect-[16/9] rounded-[4rem] overflow-hidden bg-white shadow-[0_40px_100px_-20px_rgba(0,0,0,0.08)] border border-slate-50">
            <video ref={showcaseVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
            
            {/* Floating Presenter Mirror (Host's Webcam - PiP Style) */}
            <div className="absolute top-10 right-10 w-64 aspect-[4/3] rounded-[2rem] overflow-hidden bg-slate-100 shadow-2xl border-4 border-white/40 backdrop-blur-3xl">
               <video ref={presenterVideoRef} autoPlay playsInline className="w-full h-full object-cover mirror" />
               <div className="absolute top-4 left-4 flex items-center gap-2 px-2 py-1 bg-blue-600 rounded-full shadow-md">
                  <div className="size-1 rounded-full bg-white" />
                  <span className="text-[7px] font-black text-white uppercase tracking-widest">Presenter</span>
               </div>
            </div>

            {/* Status Overlays */}
            <div className="absolute top-10 left-10 flex items-center gap-2 px-4 py-2 bg-red-500 rounded-full shadow-lg">
               <div className="size-1.5 rounded-full bg-white animate-pulse" />
               <span className="text-[9px] font-black text-white uppercase tracking-widest">Live Showcase</span>
            </div>
         </div>

         {/* Bottom Control Bar / Garment Sync */}
         <div className="mt-12 w-full grid md:grid-cols-2 gap-8 items-center">
            <div className="px-10 py-8 glass-premium rounded-[3rem] border-none flex items-center gap-6">
               <div className="size-20 relative bg-slate-50 rounded-3xl overflow-hidden border border-slate-100 p-2">
                  {activeGarment ? (
                    <Image src={activeGarment.imageUrl} alt="Live Item" fill className="object-contain" priority />
                  ) : (
                    <ShoppingBag className="h-full w-full text-slate-100" />
                  )}
               </div>
               <div>
                  <h3 className="text-xl font-black text-slate-900 capitalize italic tracking-tighter">
                    {activeGarment ? activeGarment.type : 'Waiting for sync...'}
                  </h3>
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Live from showroom</p>
               </div>
            </div>

            {activeGarment && (
               <Button 
                 onClick={startTryOn}
                 className="h-20 rounded-[3rem] bg-slate-900 text-white font-black text-xs uppercase tracking-[0.3em] gap-4 hover:scale-105 active:scale-95 transition-all shadow-2xl"
               >
                  LAUNCH VIRTUAL TRY-ON <Maximize2 className="h-4 w-4" />
               </Button>
            )}
         </div>
      </main>

      <style jsx global>{`
        .glass-premium {
          background: rgba(255, 255, 255, 0.5);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
        }
        .mirror { transform: rotateY(180deg); }
      `}</style>
    </div>
  );
}
