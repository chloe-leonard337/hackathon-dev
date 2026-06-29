import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs/internal/firstValueFrom';
import { first } from 'rxjs/internal/operators/first';
import { environment } from 'src/environments/environment';

interface MapboxGeocodingResponse {
  features: { place_name: string; text: string }[];
}

@Injectable({ providedIn: 'root' })
export class GeocodingService {

  private http = inject(HttpClient);

  /**
   * Defi 2 : transforme des coordonnees en lieu reel (ex. "Aix-en-Provence").
   * Utilise l'API de reverse geocoding Mapbox.
   */
  async reverseGeocode(lng: number, lat: number): Promise<string | null> {
    const url =
      `https://api.mapbox.com/geocoding/v5/mapbox.places/${lng},${lat}.json` +
      `?access_token=${environment.mapBox.accessToken}&language=fr&limit=1`;

    try {
      const res = await firstValueFrom(
        this.http.get<MapboxGeocodingResponse>(url).pipe(first()),
      );
      const feature = res.features?.[0];
      return feature ? feature.place_name : null;
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return null;
    }
  }
}
