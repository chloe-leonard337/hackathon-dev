import { Injectable } from '@angular/core';
import { Geolocation } from '@capacitor/geolocation';

@Injectable({ providedIn: 'root' })
export class GeolocationService {

  // Position par defaut si la geoloc est refusee/indisponible (Paris)
  public static readonly DEFAULT_POSITION = { lat: 48.8566, lng: 2.3522 };

  async getCurrentPosition(): Promise<{ lat: number, lng: number } | null> {
    try {
      // Defi 5 : on demande la permission si besoin, sans crasher si refus
      try {
        const status = await Geolocation.checkPermissions();
        if (status.location !== 'granted' && status.coarseLocation !== 'granted') {
          const req = await Geolocation.requestPermissions();
          if (req.location !== 'granted' && req.coarseLocation !== 'granted') {
            return null;
          }
        }
      } catch {
        // checkPermissions non supporte (certains navigateurs) : on tente quand meme
      }

      const position = await Geolocation.getCurrentPosition();
      return {
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      };
    } catch (error) {
      console.error('Geolocation error:', error);
      return null;
    }
  }
}
