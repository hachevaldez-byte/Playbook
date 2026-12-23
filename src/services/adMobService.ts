import mobileAds, {
  InterstitialAd,
  AdEventType,
  TestIds,
} from 'react-native-google-mobile-ads';

let isInitialized = false;
let initPromise: Promise<boolean> | null = null;

export const initializeAdMob = async (): Promise<boolean> => {
  if (isInitialized) return true;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      await mobileAds().initialize();
      isInitialized = true;
      console.log('Google Mobile Ads inicializado exitosamente.');
      return true;
    } catch (e) {
      console.warn('Google Mobile Ads no disponible en este entorno:', e);
      isInitialized = false;
      return false;
    }
  })();

  return initPromise;
};

export const getIsAdMobReady = (): boolean => isInitialized;

export interface SafeInterstitialManager {
  isLoaded: boolean;
  show: (onComplete: () => void) => void;
  destroy: () => void;
}

export const setupSafeInterstitial = (
  onAdLoadedChange?: (loaded: boolean) => void
): SafeInterstitialManager => {
  let interstitial: InterstitialAd | null = null;
  let isLoaded = false;
  let unsubscribeLoaded: (() => void) | undefined;
  let unsubscribeError: (() => void) | undefined;
  let unsubscribeClosed: (() => void) | undefined;
  let pendingOnComplete: (() => void) | null = null;

  const cleanupListeners = () => {
    if (typeof unsubscribeLoaded === 'function') unsubscribeLoaded();
    if (typeof unsubscribeError === 'function') unsubscribeError();
    if (typeof unsubscribeClosed === 'function') unsubscribeClosed();
  };

  const loadAd = () => {
    try {
      cleanupListeners();
      const adUnitId = TestIds.INTERSTITIAL;
      interstitial = InterstitialAd.createForAdRequest(adUnitId, {
        requestNonPersonalizedAdsOnly: true,
      });

      unsubscribeLoaded = interstitial.addAdEventListener(AdEventType.LOADED, () => {
        isLoaded = true;
        onAdLoadedChange?.(true);
      });

      unsubscribeError = interstitial.addAdEventListener(AdEventType.ERROR, (error) => {
        console.warn('Error en anuncio interstitial:', error);
        isLoaded = false;
        onAdLoadedChange?.(false);
      });

      unsubscribeClosed = interstitial.addAdEventListener(AdEventType.CLOSED, () => {
        isLoaded = false;
        onAdLoadedChange?.(false);
        const callback = pendingOnComplete;
        pendingOnComplete = null;
        if (callback) {
          callback();
        }
        // Pre-cargar el siguiente tras cerrar
        setTimeout(() => {
          loadAd();
        }, 1000);
      });

      interstitial.load();
    } catch (e) {
      console.warn('No se pudo cargar el interstitial de AdMob:', e);
      isLoaded = false;
      onAdLoadedChange?.(false);
    }
  };

  // Intentar cargar únicamente si ya está inicializado o esperar a que inicialice
  initializeAdMob().then((ready) => {
    if (ready) {
      loadAd();
    }
  });

  return {
    get isLoaded() {
      return isLoaded;
    },
    show: (onComplete: () => void) => {
      if (isLoaded && interstitial) {
        pendingOnComplete = onComplete;
        try {
          interstitial.show().catch((error) => {
            console.warn('Error al mostrar anuncio interstitial:', error);
            pendingOnComplete = null;
            onComplete();
          });
        } catch (e) {
          console.warn('Fallo síncrono al mostrar anuncio:', e);
          pendingOnComplete = null;
          onComplete();
        }
      } else {
        onComplete();
      }
    },
    destroy: () => {
      cleanupListeners();
      interstitial = null;
      pendingOnComplete = null;
    },
  };
};
