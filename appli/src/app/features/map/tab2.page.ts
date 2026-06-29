import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonSpinner, ModalController } from '@ionic/angular/standalone';
import { GeolocationService } from '../../core/services/geolocation.service';
import { MapService } from '../../core/services/map.service';
import { PhotoService } from '../../core/services/photo.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { PhotoDetailComponent } from '../../shared/components/photo-detail/photo-detail.component';
import { PlacePhotosComponent } from '../../shared/components/place-photos/place-photos.component';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonSpinner]
})
export class Tab2Page {

  private geolocationService = inject(GeolocationService);
  private mapService = inject(MapService);
  private photoService = inject(PhotoService);
  private feedback = inject(FeedbackService);
  private modalCtrl = inject(ModalController);

  protected mapLoaded = false;
  private mapReady = false;

  async ngAfterViewInit() {
    // Defi 5 : si la geoloc est refusee, on ne bloque pas : position par defaut
    const position = await this.geolocationService.getCurrentPosition();
    const center = position ?? GeolocationService.DEFAULT_POSITION;
    if (!position) {
      this.feedback.toast('Position indisponible : carte centree par defaut', 'medium');
    }

    try {
      await this.mapService.initMap('map', center.lat, center.lng);
      this.mapLoaded = true;
      await this.refreshPhotos();
      this.mapReady = true;
    } catch (error) {
      console.error('Could not load map', error);
      this.feedback.toast('Erreur de chargement de la carte', 'danger');
    }
  }

  // Rechargement a chaque retour sur l'onglet (nouvelles photos / suppressions)
  async ionViewWillEnter() {
    if (this.mapReady) {
      await this.refreshPhotos();
    }
  }

  private async refreshPhotos() {
    await this.photoService.loadSaved();
    this.mapService.renderPhotos(
      this.photoService.photos,
      (filepath) => this.openPhoto(filepath),
      (clusterId, coords, count) => this.onCluster(clusterId, coords, count),
    );
  }

  private async openPhoto(filepath: string) {
    const index = this.photoService.photos.findIndex(p => p.filepath === filepath);
    if (index < 0) return;
    const modal = await this.modalCtrl.create({
      component: PhotoDetailComponent,
      componentProps: { photos: this.photoService.photos, startIndex: index },
    });
    await modal.present();
  }

  // Defi 3 : peu de photos -> on ecarte (spiderfy) ; beaucoup -> modale liste
  private async onCluster(clusterId: number, coords: [number, number], count: number) {
    const filepaths = await this.mapService.getClusterLeaves(clusterId, count);
    const clusterPhotos = this.photoService.photos.filter(p => filepaths.includes(p.filepath));

    if (count <= 4) {
      this.mapService.spiderfy(coords, clusterPhotos, (fp) => this.openPhoto(fp));
    } else {
      const modal = await this.modalCtrl.create({
        component: PlacePhotosComponent,
        componentProps: { photos: clusterPhotos },
      });
      await modal.present();
    }
  }
}
