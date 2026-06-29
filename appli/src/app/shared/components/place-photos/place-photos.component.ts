import { Component, inject, Input } from '@angular/core';
import {
  IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent,
  IonGrid, IonRow, IonCol, IonImg, ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { close } from 'ionicons/icons';
import { UserPhoto } from '../../../core/services/photo.service';
import { PhotoDetailComponent } from '../photo-detail/photo-detail.component';

@Component({
  selector: 'app-place-photos',
  templateUrl: './place-photos.component.html',
  imports: [
    IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonContent,
    IonGrid, IonRow, IonCol, IonImg,
  ],
})
export class PlacePhotosComponent {

  @Input() photos: UserPhoto[] = [];

  private modalCtrl = inject(ModalController);

  constructor() {
    addIcons({ close });
  }

  async open(index: number) {
    const modal = await this.modalCtrl.create({
      component: PhotoDetailComponent,
      componentProps: {
        photos: this.photos,
        startIndex: index,
      },
    });
    await modal.present();
  }

  close() {
    this.modalCtrl.dismiss();
  }
}
