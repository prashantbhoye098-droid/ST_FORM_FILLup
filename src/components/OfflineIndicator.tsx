import React, { useEffect, useState } from 'react';
import { WifiOff, Wifi } from 'lucide-react';

export const OfflineIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator === 'undefined' ? true : navigator.onLine
  );
  const [justReconnected, setJustReconnected] = useState(false);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setJustReconnected(true);
      window.setTimeout(() => setJustReconnected(false), 3000);
    };
    const handleOffline = () => {
      setIsOnline(false);
      setJustReconnected(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline && !justReconnected) return null;

  return (
    <div className="no-print fixed bottom-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl shadow-lg border text-xs font-bold flex items-center gap-2 transition-all">
      {isOnline ? (
        <div className="bg-emerald-600 text-white px-4 py-2 rounded-xl flex items-center gap-2 shadow-lg">
          <Wifi className="w-4 h-4" />
          <span>इंटरनेट पुन्हा जोडले गेले आहे!</span>
        </div>
      ) : (
        <div className="bg-amber-500 text-slate-950 px-4 py-2 rounded-xl flex items-center gap-2 shadow-lg">
          <WifiOff className="w-4 h-4" />
          <span>तुम्ही ऑफलाईन आहात — कॅल्क्युलेटर व ऑफलाईन टूल्स सुरू राहतील.</span>
        </div>
      )}
    </div>
  );
};
