import { inject, Injectable } from '@angular/core';
import { Camera, MediaResult } from '@capacitor/camera';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Preferences } from '@capacitor/preferences';
import { GeolocationService } from './geolocation.service';

export interface UserPhoto {
  filepath: string;
  webviewPath: string;
  purchased: boolean;
  liked: boolean;
  date: string;          // ISO timestamp de capture
  lat?: number;
  lng?: number;
  location?: string;     // lieu reel (reverse geocoding), mis en cache
}

@Injectable({ providedIn: 'root' })
export class PhotoService {

  private geolocationService = inject(GeolocationService);

  public photos: UserPhoto[] = [];
  private PHOTO_STORAGE = 'photos';

  public async takePhoto(): Promise<UserPhoto> {
    const result = await Camera.takePhoto({ quality: 100 });

    // On tente de recuperer la position (sans bloquer si refusee).
    const position = await this.geolocationService.getCurrentPosition();

    const savedPhoto = await this.savePhoto(result, position);
    this.photos.unshift(savedPhoto);

    await this.persist();
    return savedPhoto;
  }

  private async savePhoto(
    cameraPhoto: MediaResult,
    position: { lat: number; lng: number } | null,
  ): Promise<UserPhoto> {
    const base64Data = await this.readAsBase64(cameraPhoto);
    const fileName = new Date().getTime() + '.jpeg';

    await Filesystem.writeFile({
      path: fileName,
      data: base64Data,
      directory: Directory.Data,
    });

    return {
      filepath: fileName,
      webviewPath: base64Data,
      purchased: false,
      liked: false,
      date: new Date().toISOString(),
      lat: position?.lat,
      lng: position?.lng,
    };
  }

  private async readAsBase64(cameraPhoto: MediaResult): Promise<string> {
    const response = await fetch(cameraPhoto.webPath!);
    const blob = await response.blob();
    return await this.convertBlobToBase64(blob) as string;
  }

  private convertBlobToBase64 = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });

  public async loadSaved() {
    const { value } = await Preferences.get({ key: this.PHOTO_STORAGE });
    const stored = (value ? JSON.parse(value) : []) as UserPhoto[];

    const loaded: UserPhoto[] = [];
    for (const photo of stored) {
      try {
        const file = await Filesystem.readFile({
          path: photo.filepath,
          directory: Directory.Data,
        });
        photo.webviewPath = `data:image/jpeg;base64,${file.data}`;
        // Compat anciennes photos sans ces champs
        photo.purchased = photo.purchased ?? false;
        photo.liked = photo.liked ?? false;
        photo.date = photo.date ?? new Date().toISOString();
        loaded.push(photo);
      } catch {
        // Fichier disparu, on ignore au lieu de crasher
      }
    }
    this.photos = loaded;
  }

  // Marque une photo comme achetee
  public async markAsPurchased(filepath: string) {
    const photo = this.photos.find(p => p.filepath === filepath);
    if (photo) {
      photo.purchased = true;
      await this.persist();
    }
  }

  // Defi 1 : like persistant
  public async toggleLike(filepath: string) {
    const photo = this.photos.find(p => p.filepath === filepath);
    if (photo) {
      photo.liked = !photo.liked;
      await this.persist();
    }
  }

  // Defi 1 : suppression (le fichier disque + l'entree)
  public async deletePhoto(filepath: string) {
    this.photos = this.photos.filter(p => p.filepath !== filepath);
    await this.persist();
    try {
      await Filesystem.deleteFile({ path: filepath, directory: Directory.Data });
    } catch {
      // Fichier deja absent, on ignore
    }
  }

  // Cache le lieu reel (reverse geocoding) pour eviter de rappeler l'API
  public async setLocation(filepath: string, location: string) {
    const photo = this.photos.find(p => p.filepath === filepath);
    if (photo) {
      photo.location = location;
      await this.persist();
    }
  }

  private async persist() {
    await Preferences.set({
      key: this.PHOTO_STORAGE,
      value: JSON.stringify(this.photos),
    });
  }
}
