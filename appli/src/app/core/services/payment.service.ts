import { Injectable } from '@angular/core';
import { Capacitor, CapacitorHttp } from '@capacitor/core';
import {
  GooglePayEventsEnum,
  PaymentSheetEventsEnum,
  Stripe,
} from '@capacitor-community/stripe';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root',
})
export class PaymentService {

  constructor() {
    // Ecouteur global d'evenement PaymentSheet
    Stripe.addListener(PaymentSheetEventsEnum.Completed, () => {
      console.log('PaymentSheetEventsEnum.Completed');
    });
    // Ecouteur global d'evenement GooglePay
    Stripe.addListener(GooglePayEventsEnum.Completed, () => {
      console.log('GooglePayEventsEnum.Completed');
    });
  }

  /**
   * Cree le PaymentIntent cote backend.
   * On utilise CapacitorHttp (requete NATIVE) : pas de CORS, et la requete
   * porte le header de contournement de la page localtunnel.
   */
  private async createPaymentIntent(): Promise<{
    paymentIntent: string;
    ephemeralKey: string;
    customer: string;
  }> {
    const res = await CapacitorHttp.post({
      url: environment.api + 'payment-sheet',
      headers: {
        'Content-Type': 'application/json',
        'bypass-tunnel-reminder': 'true',
      },
      data: {},
    });
    if (res.status >= 400) {
      throw new Error('Backend error ' + res.status);
    }
    return typeof res.data === 'string' ? JSON.parse(res.data) : res.data;
  }

  /**
   * Lance le flux d'achat d'une photo (carte bancaire via PaymentSheet).
   * Retourne true si paiement valide, false sinon.
   */
  async buyPhoto(): Promise<boolean> {
    const { paymentIntent, ephemeralKey, customer } = await this.createPaymentIntent();

    await Stripe.createPaymentSheet({
      paymentIntentClientSecret: paymentIntent,
      customerId: customer,
      customerEphemeralKeySecret: ephemeralKey,
      merchantDisplayName: 'Ma Boutique Photo',
      countryCode: 'FR',
    });

    // Web uniquement : force l'ouverture de la modale stripe-pwa-elements
    // (pas de @Watch sur "open"). No-op sur natif.
    await this.forceOpenWebPaymentSheet();

    const result = await Stripe.presentPaymentSheet();
    return result.paymentResult === PaymentSheetEventsEnum.Completed;
  }

  /**
   * Lance le flux d'achat d'une photo via Google Pay (standalone).
   * Retourne true si paiement valide, false sinon.
   */
  async buyPhotoWithGooglePay(): Promise<boolean> {
    const { paymentIntent } = await this.createPaymentIntent();

    try {
      await Stripe.createGooglePay({
        paymentIntentClientSecret: paymentIntent,
        paymentSummaryItems: [{ label: 'Photo', amount: 5.0 }],
        countryCode: 'FR',
        currency: 'EUR',
      });
    } catch (err) {
      console.error('createGooglePay failed:', err);
      return false;
    }

    const result = await Stripe.presentGooglePay();
    return result.paymentResult === GooglePayEventsEnum.Completed;
  }

  private async forceOpenWebPaymentSheet(): Promise<void> {
    if (Capacitor.getPlatform() !== 'web') {
      return;
    }
    const start = Date.now();
    while (Date.now() - start < 2000) {
      const modal: any = document.querySelector('stripe-card-element-modal stripe-modal');
      if (modal?.componentOnReady) {
        await modal.componentOnReady();
        await modal.openModal();
        return;
      }
      await new Promise((r) => requestAnimationFrame(() => r(null)));
    }
  }
}
