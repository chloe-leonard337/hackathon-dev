import { AfterViewInit, Component, ElementRef, inject, Input, OnInit, ViewChild } from '@angular/core';
import { DatePipe } from '@angular/common';
import {
  IonHeader, IonToolbar, IonButtons, IonButton, IonIcon, IonTitle, IonContent, IonFooter,
  ModalController,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { close, heart, heartOutline, trash, location as locationIcon, calendar } from 'ionicons/icons';
import { PhotoService, UserPhoto } from '../../../core/services/photo.service';
import { GeocodingService } from '../../../core/services/geocoding.service';
import { FeedbackService } from '../../../core/services/feedback.service';

@Component({
  selector: 'app-photo-detail',
  templateUrl: './photo-detail.component.html',
  styleUrls: ['./photo-detail.component.scss'],
  imports: [
    IonHeader, IonToolbar, IonButtons, IonButton, IonIcon, IonTitle, IonContent, IonFooter,
    DatePipe,
  ],
})
export class PhotoDetailComponent implements OnInit, AfterViewInit {

  @Input() photos: UserPhoto[] = [];
  @Input() startIndex = 0;

  @ViewChild('carousel') carouselRef!: ElementRef<HTMLDivElement>;

  private modalCtrl = inject(ModalController);
  private photoService = inject(PhotoService);
  private geocoding = inject(GeocodingService);
  private feedback = inject(FeedbackService);

  currentIndex = 0;

  constructor() {
    addIcons({ close, heart, heartOutline, trash, location: locationIcon, calendar });
  }

  ngOnInit() {
    this.currentIndex = this.startIndex;
    this.resolveLocation(this.current);
  }

  ngAfterViewInit() {
    // Positionne le carrousel sur la photo demandee
    requestAnimationFrame(() => {
      const el = this.carouselRef?.nativeElement;
      if (el) {
        el.scrollLeft = this.startIndex * el.clientWidth;
      }
    });
  }

  get current(): UserPhoto | undefined {
    return this.photos[this.currentIndex];
  }

  // Carrousel CSS scroll-snap : on deduit l'index depuis le defilement
  onScroll() {
    const el = this.carouselRef?.nativeElement;
    if (!el || !el.clientWidth) return;
    const index = Math.round(el.scrollLeft / el.clientWidth);
    if (index !== this.currentIndex && index >= 0 && index < this.photos.length) {
      this.currentIndex = index;
      this.resolveLocation(this.current);
    }
  }

  // Defi 2 : reverse geocoding paresseux + mise en cache
  private async resolveLocation(photo?: UserPhoto) {
    if (!photo || photo.location || photo.lat == null || photo.lng == null) {
      return;
    }
    const place = await this.geocoding.reverseGeocode(photo.lng, photo.lat);
    if (place) {
      photo.location = place;
      await this.photoService.setLocation(photo.filepath, place);
    }
  }

  // Defi 1 : like persistant
  async toggleLike() {
    const photo = this.current;
    if (!photo) return;
    await this.photoService.toggleLike(photo.filepath);
    this.feedback.toast(photo.liked ? 'Photo aimee' : 'Like retire', 'success');
  }

  // Defi 1 : suppression avec confirmation, puis retour a la galerie
  async deletePhoto() {
    const photo = this.current;
    if (!photo) return;
    const ok = await this.feedback.confirm(
      'Supprimer la photo',
      'Cette action est definitive. Voulez-vous continuer ?',
      'Supprimer',
    );
    if (!ok) return;

    await this.photoService.deletePhoto(photo.filepath);
    this.feedback.toast('Photo supprimee', 'success');
    this.close();
  }

  close() {
    this.modalCtrl.dismiss();
  }
}
