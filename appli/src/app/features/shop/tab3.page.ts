import { Component, inject } from '@angular/core';
import { IonHeader, IonToolbar, IonTitle, IonContent, IonGrid, IonRow, IonCol, IonIcon, IonButton } from '@ionic/angular/standalone';
import { PhotoService } from '../../core/services/photo.service';
import { PaymentService } from '../../core/services/payment.service';
import { FeedbackService } from '../../core/services/feedback.service';
import { addIcons } from 'ionicons';
import { lockClosed, lockOpen } from 'ionicons/icons';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  imports: [IonHeader, IonToolbar, IonTitle, IonContent, IonGrid, IonRow, IonCol, IonIcon, IonButton],
})
export class Tab3Page {

  photoService = inject(PhotoService);
  paymentService = inject(PaymentService);
  private feedback = inject(FeedbackService);

  constructor() {
    addIcons({ lockClosed, lockOpen });
  }

  async ngOnInit() {
    await this.photoService.loadSaved();
  }

  async buyPhoto(filepath: string) {
    try {
      const success = await this.paymentService.buyPhoto();
      if (success) {
        await this.photoService.markAsPurchased(filepath);
        this.feedback.toast('Achat reussi, photo debloquee !', 'success');
      } else {
        this.feedback.toast('Paiement non finalise', 'medium');
      }
    } catch (error) {
      console.error(error);
      this.feedback.alert('Erreur de paiement', "Le paiement n'a pas pu aboutir. Reessayez plus tard.");
    }
  }

  async buyPhotoWithGooglePay(filepath: string) {
    try {
      const success = await this.paymentService.buyPhotoWithGooglePay();
      if (success) {
        await this.photoService.markAsPurchased(filepath);
        this.feedback.toast('Achat reussi, photo debloquee !', 'success');
      } else {
        this.feedback.toast('Paiement Google Pay non finalise', 'medium');
      }
    } catch (error) {
      console.error(error);
      this.feedback.alert('Google Pay indisponible', "Google Pay necessite un appareil compatible et une connexion HTTPS.");
    }
  }
}
