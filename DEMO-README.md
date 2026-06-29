# SnapMap — lancer la démo

## 1. Démarrer le backend + le tunnel (sur le PC)

Double-cliquez sur **`lancer-backend-snapmap.bat`**.

Deux fenêtres s'ouvrent :
- **Backend Stripe** : `Backend Stripe sur http://localhost:4000`
- **Tunnel** : doit afficher `your url is: https://snapmap-cleo.loca.lt`

➡️ **Gardez les deux fenêtres ouvertes** pendant toute la démo. Pour arrêter : fermez-les.

L'app du téléphone est configurée pour appeler `https://snapmap-cleo.loca.lt`
(défini dans `appli/src/environments/environment.ts`).

## 2. Tester sur le téléphone

- **Galerie** : prendre des photos, like (cœur), supprimer (corbeille → confirmation → retour galerie).
- **Détail** : ouvrir une photo, swiper entre les photos, voir date + lieu réel.
- **Carte** : photos en pins miniatures, clusters (badge + 99+), clic = détail / spread / liste.
- **Boutique** : Acheter 5 € (CB) → carte test `4242 4242 4242 4242`, date future, CVC `123`.

## Réinstaller l'app après une modif

```powershell
$env:Path = "<dossier>\tools\node;" + $env:Path
$env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr'
cd "<dossier>\appli"
ionic build
npx cap sync android
cd android
.\gradlew.bat installDebug "-Dorg.gradle.java.home=C:\Program Files\Android\Android Studio\jbr"
```

## Si le tunnel localtunnel est instable (408 / 502 / coupures)

Le réseau d'entreprise (Zscaler) coupe parfois les tunnels. Deux options :

### Option A — relancer le tunnel
Fermez la fenêtre « Tunnel » et relancez `lancer-backend-snapmap.bat`.
Si l'URL affichée n'est plus `snapmap-cleo`, prévenez-moi (ou changez
`environment.ts` puis rebuild).

### Option B (fiable) — héberger le backend dans le cloud
Plus de tunnel, le téléphone appelle une URL publique stable.

1. Créez un compte gratuit sur https://render.com (ou https://glitch.com).
2. Déployez le contenu de `appli/stripe-backend` (Express).
   - Render : « New Web Service », Build `npm install`, Start `node server.js`.
   - Le `server.js` lit déjà `process.env.PORT` (fourni par l'hébergeur).
3. Définissez ces variables d'environnement côté hébergeur (le code les lit) :
   - `STRIPE_SECRET_KEY` = votre `sk_test_...`
   - `STRIPE_PUBLISHABLE_KEY` = votre `pk_test_...`
4. Récupérez l'URL publique (ex. `https://snapmap-backend.onrender.com`) et
   mettez-la dans `appli/src/environments/environment.ts` (`api: '.../'`),
   puis rebuild + réinstall.

## Notes techniques (environnement verrouillé)

- Node est embarqué dans `tools/node` (l'installation nvm du poste pointe vers un
  profil inaccessible).
- Build Android : `JAVA_HOME` doit pointer vers le JDK 21 d'Android Studio
  (`C:\Program Files\Android\Android Studio\jbr`).
- La boutique fait l'appel réseau en **natif** (`CapacitorHttp`) pour éviter le CORS.
