Audit terminé. Voici ce qui bloquera la publication (🔴) et ce qui attirera l'œil du reviewer (🟡).

🔴 Bloquants — à corriger avant le premier upload
1. Le build release est signé avec la clé debug
mobile/android/app/build.gradle.kts:31-33 :


release {
    signingConfig = signingConfigs.getByName("debug")  // ❌ Play rejettera
}
Play Console refuse tout AAB signé avec androiddebugkey. Tu dois créer un keystore d'upload dédié. Commandes :


# Génère un keystore (garde-le PRÉCIEUSEMENT — sans lui tu ne peux plus publier d'update)
keytool -genkey -v -keystore ~/echo-upload-keystore.jks \
  -keyalg RSA -keysize 2048 -validity 10000 -alias echo-upload

# Crée mobile/android/key.properties (ignoré par git)
cat > mobile/android/key.properties <<EOF
storePassword=<ton-mot-de-passe>
keyPassword=<ton-mot-de-passe>
keyAlias=echo-upload
storeFile=/Users/DATA/echo-upload-keystore.jks
EOF
Puis ajuster build.gradle.kts pour charger ce keystore. Je peux le faire — dis-moi quand tu auras créé le JKS.

2. targetSdk sous la limite Play
Depuis le 31 août 2025, Play Console exige targetSdk = 35 (Android 15) pour toute nouvelle app. build.gradle.kts:24 utilise flutter.targetSdkVersion qui, selon ta version de Flutter SDK, peut être 34. Vérifie :


cd mobile && flutter --version
grep -n targetSdkVersion ~/flutter/packages/flutter_tools/gradle/**/*.kt 2>/dev/null
Si < 35, upgrade Flutter (flutter upgrade) ou surcharge explicitement : targetSdk = 35.

3. Incohérence minSdk=23 vs description "Android 10+"
build.gradle.kts:23 : minSdk = 23 (Android 6.0).
Ta fiche Play promet "Android 10+" (API 29).

Deux choix :

Soit passer minSdk = 29 pour aligner (perds ~5 % d'appareils vivants, gain : code clipboard background plus propre)
Soit réécrire la short/full description pour dire "Android 6+"
Recommandation : minSdk = 29. En dessous d'Android 10 la restriction d'accès au clipboard en background n'existe pas, donc ton architecture "foreground service + user-foreground-only read" ne vise que 10+ de toute façon.

4. allowBackup implicitement à true
AndroidManifest.xml ne déclare pas allowBackup. Défaut = true → Android peut backuper les préférences et Hive stores (y compris les clés de chiffrement et l'historique) vers Google Drive automatiquement. Pour une app centrée sur la vie privée, c'est un contresens.

À ajouter dans <application> :


android:allowBackup="false"
android:dataExtractionRules="@xml/data_extraction_rules"
android:fullBackupContent="@xml/backup_rules"
et créer deux fichiers XML minimaux qui excluent tout. Je le fais si tu veux.

🟡 Concerns politiques Play Store (ne bloquent pas mais peuvent déclencher un rejet en review)
5. Clipboard disclosure
Google scrute particulièrement les apps qui lisent le presse-papiers. Politique officielle : [Play Console → App content → User data]. Tu dois déclarer explicitement dans Data safety :

Data type	Collected	Shared	Purpose	Optional
"Other user-generated content" (clipboard)	✓	✗	App functionality	Non
Email	✓	✗	Account management	Oui
Device ID	✓	✗	App functionality	Non
Et toujours préciser : "Data is encrypted end-to-end" + "Users can request data deletion".

6. Justification du FOREGROUND_SERVICE_DATA_SYNC
Android 14+ impose de déclarer le type d'usage. dataSync est le bon choix, mais Play te demandera en review pourquoi tu le gardes actif en background. Ton code le fait bien (mention dans ClipboardBackgroundService.kt:16-23 : "keep WebSocket alive"). Prépare cette réponse pour le formulaire.

7. RECEIVE_BOOT_COMPLETED = permission sensible
Play t'interroge sur son usage. Justification : "Reprendre la synchronisation après un redémarrage". Coche "App functionality" dans Data safety.

8. 3rd-party SDKs
google_sign_in + sign_in_with_apple → à déclarer :

Data safety : indique que Google/Apple reçoivent les données d'auth OAuth
App content → "Third-party SDKs" section
🟢 Points vérifiés OK
✅ Aucune permission abusive (QUERY_ALL_PACKAGES, SYSTEM_ALERT_WINDOW, MANAGE_EXTERNAL_STORAGE absentes)
✅ Aucun cleartext traffic en prod (http://localhost:3000 juste en fallback dev dans auth_service.dart, ne fuite pas en release)
✅ <queries> bien déclaré (package visibility Android 11+)
✅ Foreground service type correct (dataSync)
✅ Notification channel avec IMPORTANCE_LOW (bon UX, pas de spam)
✅ PendingIntent flags corrects (FLAG_IMMUTABLE sur Android 12+)
✅ MainActivity singleTop (évite de multiplier les activités au share)
✅ exported déclaré explicitement partout (Android 12+ requirement)
✅ Pas de Firebase / Analytics / Crashlytics → moins de paperasse Data safety
✅ Chiffrement E2E AES-256-GCM visible et documenté
🔵 Améliorations bonus (optionnelles)
9. Activer R8 / ProGuard
Actuellement désactivé par défaut dans Flutter. Avantages : réduit l'AAB de 30-50 %, complique le reverse engineering. À ajouter dans le bloc release :


isMinifyEnabled = true
isShrinkResources = true
proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
Puis créer mobile/android/app/proguard-rules.pro avec les règles Flutter habituelles.

10. Strings localisés pour Play
La description et les libellés d'intent (@string/process_text_label) doivent exister au moins en anglais (obligatoire) + ta langue par défaut. Vérifier android/app/src/main/res/values/strings.xml.

TL;DR — Ordre de correction
Maintenant : je crée les fichiers de backup rules + je patche build.gradle.kts (signing, minSdk, R8) si tu me donnes feu vert.
Après : tu génères le keystore d'upload, remplis key.properties, puis flutter build appbundle --release produit ton AAB signé.
Sur Play Console : remplis Data safety en suivant la section 5 ci-dessus. Ajoute la privacy policy comme je te l'ai décrit au message précédent.
Internal testing d'abord (review < 1h), puis Production.