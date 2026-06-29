import { inject, Injectable } from '@angular/core';
import { AlertController, LoadingController, ToastController } from '@ionic/angular/standalone';

@Injectable({ providedIn: 'root' })
export class FeedbackService {

  private toastCtrl = inject(ToastController);
  private alertCtrl = inject(AlertController);
  private loadingCtrl = inject(LoadingController);

  private loading: HTMLIonLoadingElement | null = null;

  // Defi 4 : toast non bloquant pour les retours d'action
  async toast(message: string, color: 'success' | 'danger' | 'medium' = 'medium', duration = 2000) {
    const toast = await this.toastCtrl.create({
      message,
      duration,
      color,
      position: 'top',
    });
    await toast.present();
  }

  // Defi 1 & 4 : modal de confirmation (ex. avant suppression)
  async confirm(header: string, message: string, confirmText = 'Confirmer'): Promise<boolean> {
    return new Promise(async (resolve) => {
      const alert = await this.alertCtrl.create({
        header,
        message,
        buttons: [
          { text: 'Annuler', role: 'cancel', handler: () => resolve(false) },
          { text: confirmText, role: 'confirm', handler: () => resolve(true) },
        ],
      });
      await alert.present();
    });
  }

  // Defi 4 : alerte simple (gestion des erreurs)
  async alert(header: string, message: string) {
    const alert = await this.alertCtrl.create({
      header,
      message,
      buttons: ['OK'],
    });
    await alert.present();
  }

  // Defi 4 : loader bloquant pour les operations longues
  async showLoading(message = 'Chargement...') {
    await this.hideLoading();
    this.loading = await this.loadingCtrl.create({ message });
    await this.loading.present();
  }

  async hideLoading() {
    if (this.loading) {
      await this.loading.dismiss();
      this.loading = null;
    }
  }
}
