import { Component, inject } from '@angular/core';
import {
  IonHeader, IonToolbar, IonTitle, IonContent, IonFab, IonFabButton, IonIcon,
  IonGrid, IonRow, IonCol, IonImg, IonSkeletonText, ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { camera, heart, images } from 'ionicons/icons';
import { PhotoService } from '../../core/services/photo.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { PhotoDetailComponent } from '../../shared/components/photo-detail/photo-detail.component';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  imports: [
    IonHeader, IonToolbar, IonTitle, IonContent, IonFab, IonFabButton, IonIcon,
    IonGrid, IonRow, IonCol, IonImg, IonSkeletonText,
  ],
})
export class Tab1Page {

  public photoService = inject(PhotoService);
  private feedback = inject(FeedbackService);
  private modalCtrl = inject(ModalController);

  loading = true;   // chargement initial de la galerie
  saving = false;   // skeleton card pendant la prise de photo

  constructor() {
    addIcons({ camera, heart, images });
  }

  async ngOnInit() {
    this.loading = true;
    try {
      await this.photoService.loadSaved();
    } finally {
      this.loading = false;
    }
  }

  async takePhoto() {
    this.saving = true;
    try {
      await this.photoService.takePhoto();
      this.feedback.toast('Photo enregistree', 'success');
    } catch (error: any) {
      // Defi 5 : on ne crashe pas et on distingue annulation / refus
      const msg = (error?.message || '').toLowerCase();
      if (msg.includes('cancel')) {
        // l'utilisateur a simplement annule : pas d'alerte
      } else {
        this.feedback.alert('Camera indisponible', "Impossible d'acceder a la camera. Verifiez les permissions de l'application.");
      }
    } finally {
      this.saving = false;
    }
  }

  async openPhoto(index: number) {
    const modal = await this.modalCtrl.create({
      component: PhotoDetailComponent,
      componentProps: {
        photos: this.photoService.photos,
        startIndex: index,
      },
    });
    await modal.present();
  }
}
