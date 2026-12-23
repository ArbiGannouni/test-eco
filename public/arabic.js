// Customer interface only. Keep stored values, editor content and addresses intact.
const words={
 'Boutique':'المتجر','Catégories':'الأقسام','Promotions':'العروض','Favoris':'المفضلة','Panier':'السلة',
 'Vitres propres.':'زجاج نظيف','Un seul outil.':'بأداة واحدة','Une touche':'لمسة','de lumière.':'من النور',
 'Pratique.':'عمليّة','À portée de main.':'وفي متناول اليد','Découvrir':'اكتشف','NOUVEAUTÉ':'جديد',
 'PRIX DE LANCEMENT':'سعر الإطلاق','ASTUCE CUISINE':'للمطبخ','Tendances du moment':'الأكثر رواجًا',
 'Cuisine & accessoires':'المطبخ ولوازمه','Éclairage & décoration':'الإضاءة والديكور','Bien-être & ambiance':'الراحة والأجواء',
 'Maison & sécurité':'المنزل والأمان','Entretien & nettoyage':'العناية والتنظيف',
 'Mini scelleuse rechargeable 3 en 1':'آلة غلق أكياس قابلة للشحن 3 في 1','Mug isotherme noir avec poignée':'كوب حراري أسود بمقبض',
 'Lampe Cristal Anneau LED':'مصباح كريستال دائري LED','Lampe LED magnétique à détecteur':'مصباح مغناطيسي بمستشعر حركة',
 'Diffuseur Volcan LED – 200 ml':'فواحة البركان LED ‏200 مل','Ferme-porte automatique':'غالق باب آلي',
 'Rasoir anti-peluches rechargeable':'مزيل وبر قابل للشحن','Raclette télescopique 3 en 1':'مسّاحة قابلة للتمديد 3 في 1',
 'Filtrer les produits':'تصفية المنتجات','Catégorie':'القسم','Toutes':'الكل','Prix minimum':'أدنى سعر','Prix maximum':'أقصى سعر',
 'Disponibilité':'التوفر','En stock':'متوفر','Épuisé':'نفد','Rupture de stock':'نفد المخزون','À confirmer':'في انتظار التأكيد',
 'Réinitialiser':'إعادة ضبط','Sélection':'الاختيار','Prix croissant':'الأقل سعرًا','Prix décroissant':'الأعلى سعرًا',
 'Tout afficher':'عرض الكل','Résultats de recherche':'نتائج البحث','Tous les produits':'كل المنتجات','Aucun produit à afficher.':'لا توجد منتجات.',
 'Livraison incluse':'التوصيل مشمول','Paiement à la livraison':'الدفع عند الاستلام','Partager':'مشاركة','Lien copié':'تم نسخ الرابط',
 'Commander maintenant':'اطلب الآن','Ajouter au panier':'أضف إلى السلة','Caractéristiques':'المواصفات','Produits similaires':'منتجات مشابهة',
 'Couleur / taille':'اللون / المقاس','Quantité':'الكمية','Commander':'إتمام الطلب','Votre commande':'طلبك','Articles':'المنتجات',
 'Livraison':'التوصيل','Incluse':'مشمول','Total à payer':'المبلغ المطلوب','Nom et prénom':'الاسم واللقب','Téléphone':'الهاتف',
 'Gouvernorat':'الولاية','Choisir un gouvernorat':'اختر الولاية','Ville':'المدينة','Choisir le gouvernorat d’abord':'اختر الولاية أولاً',
 'Choisir une ville':'اختر المدينة','Adresse complète':'العنوان الكامل','Confirmer la commande':'تأكيد الطلب',
 'En validant, vous acceptez les':'بتأكيد الطلب توافق على','conditions de vente':'شروط البيع','Commande reçue':'تم استلام الطلب',
 'Nous vous contacterons pour confirmer la livraison.':'سنتصل بك لتأكيد التوصيل.','Suivre ma commande':'تتبّع طلبي',
 'Conservez le lien de suivi. Il est privé.':'احتفظ برابط التتبع الخاص بك.','Rechercher un produit…':'ابحث عن منتج…',
 'Délai à confirmer selon votre ville.':'مدة التوصيل حسب مدينتك.','Demander le délai avant de commander':'اسأل عن المدة قبل الطلب',
 'Questions fréquentes':'الأسئلة الشائعة','Quand vais-je recevoir ma commande ?':'متى يصل طلبي؟','Comment payer ?':'كيف أدفع؟',
 'Payez à la livraison. Le prix affiché inclut la livraison en Tunisie.':'ادفع عند الاستلام. السعر يشمل التوصيل داخل تونس.',
 'Comment suivre ou retourner ma commande ?':'كيف أتتبع طلبي أو أرجعه؟','Utilisez votre':'استعمل','lien de suivi privé':'رابط التتبع الخاص',
 'ou consultez les':'أو راجع','conditions de retour':'شروط الإرجاع','Suivi de commande':'تتبع الطلب','Retours':'الإرجاع','Confidentialité':'الخصوصية',
 'Conditions générales de vente':'شروط البيع','Retour en haut ↑':'العودة للأعلى ↑','Votre panier est vide.':'السلة فارغة.','Continuer mes achats':'تابع التسوق'
}
export function translate(root){
 if(!root||document.documentElement.lang!=='ar')return
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
 for(let node=walker.nextNode();node;node=walker.nextNode()){
  const el=node.parentElement
  if(!el||el.closest('script,style,textarea'))continue
  const next=node.data.split(' · ').map(part=>Object.hasOwn(words,part.trim())?part.replace(part.trim(),words[part.trim()]):part).join(' · ')
  if(next===node.data)continue
  if(el.tagName==='OPTION'&&!el.hasAttribute('value'))el.value=el.textContent
  node.data=next
 }
 for(const el of root.querySelectorAll('[placeholder],[aria-label]')){
  for(const attr of ['placeholder','aria-label']){
   const value=el.getAttribute(attr)
   if(Object.hasOwn(words,value))el.setAttribute(attr,words[value])
  }
 }
}
