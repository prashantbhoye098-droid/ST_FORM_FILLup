import React, { useEffect, useRef } from 'react';
import { AdminSettings } from '../types/admin';

interface AdSenseBannerProps {
  adminSettings: AdminSettings;
  position: 'top' | 'sidebar' | 'bottom';
  adSlot?: string;
  adFormat?: 'auto' | 'horizontal' | 'rectangle';
}

const isValidPublisherId = (id?: string) => !!id && /^ca-pub-\d{10,20}$/.test(id.trim());
const isValidAdSlot = (slot?: string) => !!slot && /^\d{6,20}$/.test(slot.trim()) && slot.trim() !== '1234567890';

export const AdSenseBanner: React.FC<AdSenseBannerProps> = ({
  adminSettings,
  position,
  adSlot,
  adFormat = 'auto'
}) => {
  const pushedRef = useRef(false);
  const isEnabled = adminSettings.adsense?.enabled ?? true;
  const publisherId = adminSettings.adsense?.publisherId?.trim();

  const configuredSlot =
    adSlot?.trim() ||
    (position === 'top'
      ? adminSettings.adsense?.topAdSlot?.trim()
      : position === 'sidebar'
      ? adminSettings.adsense?.sidebarAdSlot?.trim()
      : adminSettings.adsense?.bottomAdSlot?.trim()) ||
    '';

  const canRenderLiveAd =
    isEnabled &&
    !(position === 'top' && !adminSettings.adsense?.showTopBanner) &&
    !(position === 'sidebar' && !adminSettings.adsense?.showSidebarBanner) &&
    !(position === 'bottom' && !adminSettings.adsense?.showBottomBanner) &&
    isValidPublisherId(publisherId) &&
    isValidAdSlot(configuredSlot);

  useEffect(() => {
    if (!canRenderLiveAd || pushedRef.current || typeof window === 'undefined') return;
    try {
      ((window as any).adsbygoogle = (window as any).adsbygoogle || []).push({});
      pushedRef.current = true;
    } catch {
      // Ignore duplicate push attempts in SPA re-renders
    }
  }, [canRenderLiveAd, publisherId, configuredSlot]);

  // Do not render dummy ad slots or empty placeholder boxes — Auto Ads in index.html still run cleanly
  if (!canRenderLiveAd) return null;

  return (
    <div className="no-print w-full flex flex-col items-center justify-center my-2 p-1 bg-slate-50 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden text-center">
      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block mb-0.5">
        जाहिरात (Advertisement)
      </span>
      <ins
        className="adsbygoogle"
        style={{ display: 'block', minHeight: position === 'top' ? '60px' : '90px', width: '100%' }}
        data-ad-client={publisherId}
        data-ad-slot={configuredSlot}
        data-ad-format={adFormat}
        data-full-width-responsive="true"
      />
    </div>
  );
};
