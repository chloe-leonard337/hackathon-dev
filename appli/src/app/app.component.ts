import { Component } from '@angular/core';
import { IonApp, IonRouterOutlet } from '@ionic/angular/standalone';
import { Stripe } from '@capacitor-community/stripe';
import { addIcons } from 'ionicons';
import { close } from 'ionicons/icons';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  imports: [IonApp, IonRouterOutlet],
})
export class AppComponent {
  constructor() {
    addIcons({ close });
    Stripe.initialize({
      publishableKey: 'pk_test_51TnaPPHEmxLDerzdELK9ob89dC5RQaR5zcZFpokwks9y3lM335mAT11vue3u8WRsIKrD5NDP13O6HpRr112k7qP200xujFO8Cz',
    });
  }
}
