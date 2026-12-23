# LMG 27 Prono

Plateforme indépendante de pronostics sportifs **LMG 27 Prono** avec pronostics gratuits, matchs uniques à `1 000 FCFA`, abonnements VIP tout inclus, scores de football en direct et paiement mobile **SasPay (FCFA)**.

## Tarifs configurés
- **VIP 1 Semaine** : `15 000 FCFA` (7 jours)
- **VIP 2 Semaines** : `25 000 FCFA` (14 jours)
- **VIP 1 Mois** : `40 000 FCFA` (30 jours)
- **Matchs Uniques** : `1 000 FCFA` (inclus gratuitement pour les membres VIP)

## Démarrage en local
```bash
npm install
npx prisma db push
npm run db:seed
npm run dev
```

## Comptes de démonstration
- **Admin** : `admin@lmg27prono.com` / `AdminLMG27!` → `/admin`
- **Membre test** : `membre@lmg27prono.com` / `Membre27!`

## Mise en ligne sur Render (Gratuit / Blueprint 1 clic)
1. Pousse ce dossier dans un dépôt **GitHub** (privé ou public).
2. Connecte-toi sur [render.com](https://render.com) → **New +** → **Blueprint** → sélectionne ton dépôt GitHub `lmg27-prono`.
3. Render lit automatiquement `render.yaml`, installe, compile et te fournit ton URL HTTPS gratuite (`https://lmg27-prono.onrender.com`).
4. Renseigne `NEXT_PUBLIC_APP_URL` avec ton URL Render.
5. *(Recommandé dès que tu as de vrais clients)* : passe sur un plan Render avec **Persistent Disk** monté sur `/var/data`, puis règle `DATABASE_URL="file:/var/data/prod.db"` et `STORAGE_DIR="/var/data/storage"` pour conserver la base et les captures entre chaque redéploiement.

## Mise en ligne sur Railway (avec Volume persistant inclus)
1. Pousse ce dossier sur **GitHub**.
2. Sur [railway.app](https://railway.app) → **New Project** → **Deploy from GitHub repo** (Railway détecte automatiquement le `Dockerfile`).
3. Ajoute un **Volume** monté sur `/data`.
4. Dans **Variables**, ajoute :
   - `DATABASE_URL="file:/data/prod.db"`
   - `STORAGE_DIR="/data/storage"`
   - `JWT_SECRET="<longue-chaine-aleatoire>"`
   - `NEXT_PUBLIC_APP_URL="https://ton-site.up.railway.app"`
   - `SASPAY_MODE="sandbox"` (puis `"production"` avec tes clés SasPay)
5. Dans **Settings → Networking**, clique sur **Generate Domain** pour obtenir ton lien HTTPS gratuit.

## Passer SasPay en Production
Ajoute dans les variables d'environnement de Render ou Railway :
```env
SASPAY_MODE="production"
SASPAY_BASE_URL="https://api.saspay.com/v1"
SASPAY_API_KEY="ta_cle_api"
SASPAY_API_SECRET="ton_secret_api"
SASPAY_WEBHOOK_SECRET="ton_secret_webhook"
SASPAY_CURRENCY="XOF"
```
Webhook à configurer dans ton tableau de bord SasPay :
`https://ton-domaine/api/payments/saspay/webhook`
