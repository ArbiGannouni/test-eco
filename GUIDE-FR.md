# Exploitation de Velnori

## Commandes

La production exige LIVE_CHECKOUT=true et une base PostgreSQL. Sans ces réglages, la validation est désactivée. Les essais locaux utilisent un répertoire isolé, un ADMIN_EMAIL fictif et LIVE_CHECKOUT=true. Ne jamais utiliser les données ou mots de passe de production pour les tests. Définir SUPPORT_WHATSAPP au format international numérique.

Les articles conservent leurs prix en TND. Les frais facturés sont de 8 DT par commande par défaut. Dans Réglages, le coût du transporteur est distinct du prix facturé au client. Les nouvelles commandes reprennent ce coût et les coûts unitaires connus au moment de la commande. Le vendeur peut les corriger pour chaque commande.

Dans Commandes, ouvrir Gérer. Copier la fiche pour Ecomness, vérifier les produits et la disponibilité dans le portail du fournisseur, puis saisir la commande une seule fois. Cocher la transmission et enregistrer. Le module serveur commerce.mjs contient la fonction de préparation manualEcomness. Aucun appel fournisseur automatique. Avant toute automatisation, exiger la documentation officielle, les identifiants côté serveur, un environnement de test, la correspondance des références et une règle de déduplication. Le suivi est mis à jour par le vendeur. Partager le lien de suivi uniquement avec le client concerné. Le lien contient un identifiant aléatoire. Il ne révèle pas les coordonnées.

## Stock et marge

Une quantité vide signifie disponibilité à confirmer. Zéro bloque la vente. Le stock renseigné est réservé à la commande. Une annulation ou un retour réintègre les unités réservées. Ne marquer un retour qu’après réception et ajuster le stock si un produit est invendable. Les dates de promotion sont inclusives, heure de Tunis. Le prix de base reste inchangé.

Le chiffre d’affaires additionne les commandes livrées en TND, frais facturés inclus. Le bénéfice soustrait les cinq coûts réellement supportés. Pour les annulations et retours, les recettes sont nulles. Corriger les coûts pour refléter les remboursements. Un champ vide exclut la commande du bénéfice et un zéro indique un coût nul. Les visites comptent les sessions par onglet, hors aperçus et administrateurs connectés. La conversion est indicative et commence avec cette version. Les exports suivent les filtres actifs et contiennent des données personnelles.

## Protection et sauvegarde

Limiter les exports aux besoins opérationnels. Les fichiers Excel et CSV ne sont pas chiffrés. Éviter les appareils partagés, se déconnecter et conserver les sauvegardes hors du dépôt. Vérifier les textes légaux et compléter les coordonnées du vendeur, les délais, modalités de retour et règles de conservation dans Réglages.

Dans Réglages, exporter régulièrement une sauvegarde chiffrée avec une phrase secrète unique. La conserver séparément de la phrase secrète. Sous Linux ou macOS, exécuter avec Node 22 ou supérieur la commande suivante puis saisir la phrase secrète dans le terminal.

    node backup.mjs sauvegarde.zip.enc sortie.zip

Le ZIP contient boutique.json (produits, commandes, réglages, visites et design) et les médias téléversés référencés. Les ressources statiques sont dans Git, les photos distantes externes restent des liens. Les sessions et informations de connexion ne sont pas incluses. Restaurer d’abord sur une base de test vide avec le schéma de storage.mjs. Copier les valeurs products, design et visits dans nuvora_data aux clés correspondantes, réunir settings et deliveryCost dans la clé settings, et inscrire chaque image sous sa clé img-… en chaîne JSON base64. Insérer chaque commande dans nuvora_orders avec son id, sa date comme created et son objet comme value. Créer de nouveaux accès administrateur. Ne jamais écraser directement une base active.
