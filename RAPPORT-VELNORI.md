# Velnori — Rapport avant déploiement

La base de production a été consultée en lecture seule avant modification. Les huit fiches possèdent déjà un SKU, un stock, un coût fournisseur et une vidéo. Les dix commandes observées étaient déjà classées comme tests. Un appareil était inscrit aux notifications. Le coût interne de livraison est de 8 TND, le supplément client de 0 TND.

Cette version est locale. Aucun prix, coût, stock, produit ou enregistrement réel n’a été modifié. Le thème, les couleurs, le logo et les médias existants sont conservés. Aucun nouvel abonnement, aucune commande réelle et aucun envoi à Ecomness.

## Modifications et fonctions réutilisées

| Domaine | Résultat |
|---|---|
| Commandes | Achat direct indépendant du panier avec quantité, paiement à la réception et livraison incluse. Le serveur recalcule le prix en millimes selon la promotion active et vérifie les quantités, le stock, le téléphone et la ville selon le gouvernorat. Le délai configuré apparaît avant confirmation. À défaut, il reste à confirmer avec la boutique. |
| Stock | Le verrou PostgreSQL existant protège les réservations. Contrôle de version, réutilisation sûre d’une requête, rejet d’un deuxième envoi identique en attente ou confirmé dans les deux minutes. Une annulation ou un retour libère la réservation une seule fois. |
| Administration | Tests masqués par défaut et consultables par filtre. Recherche, dates, exports CSV et Excel. Notes, motifs internes et historique. La file Ecomness regroupe les commandes réelles confirmées, actives et non transmises. Copier la fiche puis cocher la transmission après saisie manuelle chez le fournisseur. |
| Rentabilité | Estimation à la commande selon les coûts connus. Marge prévue si livrée, frais de retour préremplis au retour si configurés. Pour les statuts finaux, saisir et valider les coûts réels. En cas de retour, tenir compte des remboursements fournisseur et vérifier les frais réellement facturés. |
| Catalogue | Recherche, filtres, sélection groupée, archivage réversible, CSV, fournisseur, date de vérification et alerte de stock faible. Seuil initial de cinq unités, modifiable. Les variantes partagent le prix du produit et ont un SKU et un stock propres. Le stock vendu devient la somme des variantes. Gestion existante des catégories et promotions programmées conservée. Badges limités aux remises actives. |
| Boutique | Filtres prix, catégorie et disponibilité, suggestions, FAQ, zoom, balayage, miniatures différées, liens sociaux configurables et bannières mobiles réorganisées. Arabe RTL facultatif sur les principales interactions. Le français reste la langue par défaut. Les textes libres, pages juridiques et écrans administratifs restent en français. |
| SEO | Origine canonique https://velnori.me. HTML produit avec titre, description, image Open Graph et Product/Offer en TND sans avis inventés. Sitemap dynamique de l’accueil et des produits non archivés. Directives d’exclusion des zones privées. Les fragments de suivi et du tableau de bord ne sont pas envoyés au serveur. |
| Mesure | Graphiques, dates en heure de Tunis, ventes et panier moyen livrés en TND, taux par période et parcours agrégé. Première source utm_source par session parmi tiktok, facebook et instagram, sinon trafic direct ou autre. La source est associée à la commande. Aucune identité dans les compteurs de visite. |
| Sécurité | Autorisation serveur des routes admin, session sécurisée HttpOnly SameSite Strict d’une heure, révocation à la déconnexion, contrôle d’origine, limites de requêtes. Champs publics du catalogue explicitement sélectionnés. Le suivi par lien privé masque identité, adresse, coûts et notes. Les exports nécessitent une session valide. Les CSV et Excel téléchargés sont lisibles en clair et doivent rester privés. |

## Restauration

Dans Réglages, télécharger d’abord une sauvegarde récente. Conserver son mot de passe séparément. Le navigateur déchiffre localement le fichier sélectionné. Le serveur authentifié valide les données et présente les écarts avant confirmation par le mot RESTAURER. Les WebP absents sont ajoutés sans remplacer les fichiers existants. Les données sont rétablies en transaction. Une interruption peut laisser un média ajouté sans référence.

La restauration refuse un changement de prix ou de promotion, un produit existant absent, une commande existante absente ou modifiée, une réservation incompatible ou un aperçu périmé. Elle peut récupérer des commandes manquantes. Les compteurs ne diminuent pas. Stocks, coûts, fiches, apparence et réglages peuvent revenir aux valeurs sauvegardées après confirmation. Une visite peut invalider l’aperçu. Les comptes, sessions, clés et abonnements Push ne sont pas importés. Limites de 64 Mo par archive et 3,9 Mo par fichier interne. Conserver séparément les fichiers statiques et les vidéos externes.

## Vérifications locales

- Douze tests Node réussis avec `node --test *.test.mjs`. Conserver l’isolation standard des processus. Une tentative de regrouper les suites dans un processus a entraîné un conflit entre leurs répertoires temporaires.
- PostgreSQL en mémoire avec PGlite. Sessions, doublon malgré un stock suffisant, réservation, annulation, limites de requêtes, compteurs, refus d’une mauvaise confirmation ou d’un aperçu périmé et restauration valide. Le script tests/postgres.mjs requiert @electric-sql/pglite, utilisé séparément de la production.
- Chromium avec Playwright sur serveur local temporaire. Trois bannières à 320, 360, 390 et 1 280 px, géométrie mobile, recherche, favoris, zoom, panier conservé, achat direct de deux unités fictives, zéro supplément, accès admin refusé sans session, connexion, notes, filtre tests, UTM, fiche produit, sauvegarde et restauration chiffrées, délai, lien social et formulaire arabe. Le script tests/storefront.py reçoit le chemin d’une copie publique de /api/store avec les fichiers img-* voisins. Il crée ses propres données de commande.
- Simulation Web Push avec tests/push.py dans Chromium après fermeture de la fenêtre de l’application et arrêt des workers. Notification et reçu en arrière-plan observés. Aucune sollicitation d’un fournisseur réel. La réception sur téléphone reste à vérifier.

## Avant la mise en ligne

1. Vérifier l’éligibilité de l’offre actuelle à une boutique commerciale et les quotas gratuits. Conserver la base actuelle, ses variables de connexion, ADMIN_EMAIL, LIVE_CHECKOUT et ORDER_PUSH_KEYS. Le compte PostgreSQL doit pouvoir créer la table velnori_limits. Ne pas initialiser une nouvelle base avec le catalogue d’exemple.
2. Télécharger la sauvegarde actuelle. Compléter les délais réels, les frais d’emballage, de confirmation et de retour et les liens sociaux officiels. Mettre zéro seulement pour un coût réellement nul. Vérifier les droits sur les futurs médias et les mentions légales.
3. Les visites anciennes sans date restent dans le total global. Les nouvelles étapes sont comptées une fois par onglet et par jour. Les sessions administrateur et commandes de test sont exclues autant que possible. Les visites anonymes précédant une connexion ou un classement en test ne peuvent pas être retirées rétrospectivement. Les étapes agrégées ne constituent pas des parcours individuels.

## Après publication

- Vérifier HTTPS, /robots.txt, /sitemap.xml et les huit fiches. Contrôler les redirections permanentes de velnori.vercel.app et test-eco-three.vercel.app pour l’accueil, les produits, robots et sitemap. Les API et /commandes/ restent sur leur origine. Les cookies sont propres à chaque domaine. Se reconnecter sur velnori.me si nécessaire.
- Web Push existant réutilisé. Seul le numéro de commande est envoyé à l’appareil. Sur l’Oppo, ouvrir https://velnori.me/commandes/ dans Chrome et autoriser les notifications. Utiliser « Réparer les notifications » si nécessaire. Lancer « Tester en arrière-plan » puis revenir à l’accueil. Vérifier les réglages de données et de batterie de Chrome et de l’application. Le système choisit le son en arrière-plan et peut suspendre la réception après un arrêt forcé.

## Mise à jour du compteur de visites

Dans **Vue d’ensemble**, les cartes du jour et du mois se basent sur le calendrier de Tunis. Les ventilations par jour, mois et lieu utilisent les filtres de dates et affichent les périodes avec activité. Les visites sont comptées par session quotidienne, sans identification des personnes uniques.

Le bouton **Réinitialiser les visites** demande confirmation et mémorise le total actuel comme point de départ pour tous les administrateurs. Il conserve le total historique, les statistiques, le taux de conversion et les commandes. Cette préférence reste propre à la base de destination lors d’une restauration.

Vercel fournit le pays et la ville approximative pour les nouvelles visites lorsque disponibles. Les compteurs de localisation sont agrégés par jour, sans GPS ni adresse IP enregistrée dans les statistiques. Les visites antérieures sans position restent dans « Lieu inconnu ». Aucun compte Google Analytics nécessaire.

Trois tests Node supplémentaires, les essais PostgreSQL et le parcours Chromium ont réussi. Les tests couvrent le filtrage par date, les lieux inconnus, le refus hors session, l’annulation et la confirmation de la remise à zéro. La géolocalisation réelle reste à vérifier après publication sur Vercel.
