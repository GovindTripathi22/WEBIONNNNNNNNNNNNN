'use client';

import React, { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { Button } from '@/components/ui/button';
import { 
  Camera, 
  RefreshCw, 
  Settings,
  Smartphone,
  Video,
  VideoOff,
  Maximize2,
  ChevronRight,
  Sparkles,
  ExternalLink,
  Copy,
  Monitor
} from 'lucide-react';
import { toast } from 'sonner';
import { LiveSession } from '@/lib/types';

export default function SenderPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = React.use(params);
  const [session, setSession] = useState<LiveSession | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  
  // Camera States
  const [showcaseStream, setShowcaseStream] = useState<MediaStream | null>(null);
  const [presenterStream, setPresenterStream] = useState<MediaStream | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [showcaseDeviceId, setShowcaseDeviceId] = useState<string>('');
  const [presenterDeviceId, setPresenterDeviceId] = useState<string>('');

  const [socket, setSocket] = useState<Socket | null>(null);
  const showcaseVideoRef = useRef<HTMLVideoElement>(null);
  const presenterVideoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);

  // Socket setup & WebRTC Host Logic
  useEffect(() => {
    const socketInstance = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001');
    setSocket(socketInstance);
    socketInstance.emit('join_session', { sessionId });

    socketInstance.on('answer', async (answer) => {
      await peerConnectionRef.current?.setRemoteDescription(new RTCSessionDescription(answer));
    });

    socketInstance.on('ice-candidate', async (candidate) => {
      await peerConnectionRef.current?.addIceCandidate(new RTCIceCandidate(candidate));
    });

    socketInstance.on('request_stream', async () => {
      // Small delay to ensure tracks are ready
      setTimeout(() => initiateWebRTC(socketInstance), 1000);
    });

    return () => { socketInstance.disconnect(); };
  }, [sessionId, showcaseStream, presenterStream]);

  const initiateWebRTC = async (s: Socket) => {
    // If connection exists, close it to start fresh for a new requester in this 1:1 simple demo
    if (peerConnectionRef.current) peerConnectionRef.current.close();
    
    const pc = new RTCPeerConnection({
      iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
    });
    peerConnectionRef.current = pc;

    // Add Showcase Tracks
    if (showcaseStream) {
      showcaseStream.getTracks().forEach(track => pc.addTrack(track, showcaseStream));
    }
    // Add Presenter Tracks
    if (presenterStream) {
      presenterStream.getTracks().forEach(track => pc.addTrack(track, presenterStream));
    }

    // Inform the receiver about which stream is which
    const streamInfo = {
      showcaseId: showcaseStream?.id,
      presenterId: presenterStream?.id
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        s.emit('ice-candidate', { sessionId, candidate: event.candidate });
      }
    };

    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    s.emit('offer', { sessionId, offer, streamInfo });
  };

  // Enumerate Devices
  useEffect(() => {
    navigator.mediaDevices.enumerateDevices().then(d => {
      const videoDevices = d.filter(device => device.kind === 'videoinput');
      setDevices(videoDevices);
      if (videoDevices.length > 0) {
        setShowcaseDeviceId(videoDevices[0].deviceId);
        if (videoDevices.length > 1) setPresenterDeviceId(videoDevices[1].deviceId);
      }
    });
  }, []);

  const startShowcaseCam = async () => {
    try {
      if (showcaseStream) showcaseStream.getTracks().forEach(t => t.stop());
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { deviceId: showcaseDeviceId ? { exact: showcaseDeviceId } : undefined } 
      });
      setShowcaseStream(stream);
      if (showcaseVideoRef.current) showcaseVideoRef.current.srcObject = stream;
    } catch (err) { toast.error('Check your Camera settings'); }
  };

  const startPresenterCam = async () => {
    try {
      if (presenterStream) presenterStream.getTracks().forEach(t => t.stop());
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { deviceId: presenterDeviceId ? { exact: presenterDeviceId } : undefined } 
      });
      setPresenterStream(stream);
      if (presenterVideoRef.current) presenterVideoRef.current.srcObject = stream;
    } catch (err) { toast.error('Check your Webcam settings'); }
  };

  const scanGarment = async () => {
    if (!showcaseVideoRef.current || !canvasRef.current || !socket) return;
    setIsScanning(true);
    const video = showcaseVideoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);

    canvas.toBlob(async (blob) => {
      if (!blob) { setIsScanning(false); return; }
      const formData = new FormData();
      formData.append('image', blob, 'scan.jpg');
      try {
        const res = await fetch(`/api/live/${sessionId}/garment`, { method: 'POST', body: formData });
        if (res.ok) {
          const data = await res.json();
          setSession(data);
          const latest = data.scannedGarments[data.scannedGarments.length - 1];
          socket.emit('sync_garment', { sessionId, garment: latest });
          toast.success('Live Sync Completed');
        }
      } catch (err) { toast.error('Sync Failed'); } 
      finally { setIsScanning(false); }
    }, 'image/jpeg', 0.8);
  };

  return (
    <div className="min-h-screen bg-[#FDFDFF] font-sans selection:bg-blue-50 overflow-hidden">
      {/* Top Bar Navigation */}
      <nav className="fixed top-0 inset-x-0 h-20 px-10 flex items-center justify-between z-50">
        <div className="flex items-center gap-4">
           <div className="size-3 rounded-full bg-blue-500 animate-pulse shadow-[0_0_15px_rgba(59,130,246,0.6)]" />
           <span className="text-[10px] font-black uppercase tracking-[0.4em] text-slate-900">Live Showroom</span>
        </div>
        <div className="flex items-center gap-4">
           <Button variant="ghost" size="icon" className="rounded-full hover:bg-slate-50 transition-colors">
              <Settings className="h-5 w-5 text-slate-400" />
           </Button>
           <div className="h-4 w-px bg-slate-100 mx-2" />
           <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Session ID: {sessionId}</div>
        </div>
      </nav>

      {/* Main Experience - Single View Dual Camera */}
      <main className="relative h-screen w-full flex items-center justify-center p-12">
         
         {/* Layer 1: The Main Gallery (Showcase Cam) */}
         <div className="relative w-full max-w-6xl aspect-[16/9] rounded-[4rem] overflow-hidden bg-white shadow-[0_40px_100px_-20px_rgba(0,0,0,0.08)] border border-slate-50 animate-in zoom-in-95 duration-1000">
            {!showcaseStream ? (
               <div className="absolute inset-0 flex flex-col items-center justify-center bg-white">
                  <div className="h-14 w-14 bg-blue-50 rounded-2xl flex items-center justify-center mb-8">
                     <Smartphone className="h-6 w-6 text-blue-500" />
                  </div>
                  <h2 className="text-xl font-bold text-slate-900 mb-6">Connect Showroom Camera</h2>
                  <select 
                    value={showcaseDeviceId}
                    onChange={(e) => setShowcaseDeviceId(e.target.value)}
                    className="mb-8 bg-slate-50 border-none rounded-2xl px-6 py-3 text-xs font-bold text-slate-500 focus:ring-2 ring-blue-500/10 cursor-pointer"
                  >
                     {devices.map(d => <option key={d.deviceId} value={d.deviceId}>{d.label || 'Standard Camera'}</option>)}
                  </select>
                  <Button onClick={startShowcaseCam} className="h-14 px-10 rounded-full bg-slate-900 text-white font-black text-xs uppercase tracking-widest shadow-2xl hover:scale-105 active:scale-95 transition-all">
                     ACTIVATE DROIDCAM
                  </Button>
               </div>
            ) : (
               <>
                  <video ref={showcaseVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
                  {/* Floating Presenter Mirror (Webcam - PiP Style) */}
                  <div className="absolute top-10 right-10 w-64 aspect-[4/3] rounded-[2rem] overflow-hidden bg-slate-100 shadow-2xl border-4 border-white/40 backdrop-blur-3xl group animate-in slide-in-from-right-12 duration-700">
                     {!presenterStream ? (
                        <div className="h-full w-full flex flex-col items-center justify-center bg-slate-50 grayscale">
                           <VideoOff className="h-6 w-6 text-slate-300 mb-3" />
                           <Button variant="ghost" onClick={startPresenterCam} className="text-[9px] font-black text-blue-600 uppercase tracking-widest hover:bg-transparent">Link Face Cam</Button>
                        </div>
                     ) : (
                        <video ref={presenterVideoRef} autoPlay playsInline className="w-full h-full object-cover mirror" />
                     )}
                     <div className="absolute inset-0 bg-gradient-to-t from-black/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  
                  {/* Dynamic Status Badges */}
                  <div className="absolute bottom-10 left-10 flex gap-3">
                     <div className="px-5 py-2 glass-premium rounded-full border-none shadow-xl flex items-center gap-2">
                        <Monitor className="h-3 w-3 text-blue-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-800">DroidCam Active</span>
                     </div>
                     <div className="px-5 py-2 bg-white/10 backdrop-blur-md rounded-full border border-white/20 shadow-xl flex items-center gap-2">
                        <Sparkles className="h-3 w-3 text-white" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-white">Live Sync Ready</span>
                     </div>
                     <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => {
                          const url = `${window.location.origin}/live/${sessionId}/receiver`;
                          navigator.clipboard.writeText(url);
                          toast.success('Buyer link copied!');
                          window.open(url, '_blank');
                        }}
                        className="px-5 py-2 bg-white rounded-full border border-slate-100 shadow-xl flex items-center gap-2 hover:bg-slate-50"
                     >
                        <ExternalLink className="h-3 w-3 text-blue-500" />
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-800">View Buyer View</span>
                     </Button>
                  </div>
               </>
            )}
         </div>

         {/* Layer 2: Ultra-Minimalist Control (Bottom Center) */}
         <div className="fixed bottom-12 inset-x-0 flex justify-center z-50">
            <button 
               onClick={scanGarment} 
               disabled={!showcaseStream || isScanning} 
               className="group relative h-20 px-12 bg-white rounded-full shadow-[0_20px_60px_-15px_rgba(37,99,235,0.4)] flex items-center gap-4 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:grayscale"
            >
               <div className="absolute -inset-1 bg-gradient-to-r from-blue-400 to-blue-600 rounded-full blur opacity-20 group-hover:opacity-40 transition-opacity" />
               <div className="relative flex items-center gap-3">
                  {isScanning ? <RefreshCw className="h-6 w-6 text-blue-600 animate-spin" /> : <Camera className="h-6 w-6 text-blue-600" />}
                  <span className="text-xs font-black uppercase tracking-[0.2em] text-slate-900 border-l border-slate-100 pl-4">{isScanning ? 'Syncing...' : 'Scan & Sync'}</span>
               </div>
            </button>
         </div>
      </main>

      <canvas ref={canvasRef} className="hidden" />
      
      <style jsx global>{`
        .mirror { transform: rotateY(180deg); }
        .glass-premium {
          background: rgba(255, 255, 255, 0.4);
          backdrop-filter: blur(25px);
          -webkit-backdrop-filter: blur(25px);
        }
      `}</style>
    </div>
  );
}
