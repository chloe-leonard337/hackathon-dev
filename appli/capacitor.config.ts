import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'io.ionic.starter',
  appName: 'appli',
  webDir: 'www',
  server: {
    // Autorise les appels HTTP en clair (backend Stripe sur le reseau local)
    cleartext: true,
  },
  android: {
    // La WebView est servie en https://localhost : autoriser le mixed content
    // pour appeler le backend en http://192.168.x.x
    allowMixedContent: true,
  },
};

export default config;
