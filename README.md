# Mes gains en bourse

Petite appli pour suivre des investissements en séparant l'argent de maman et le sien.

Un seul code source, `www/index.html`, sert aux trois versions :

| Version | Technique | Résultat |
|---|---|---|
| Web / PWA | HTML, CSS, JavaScript | site GitHub Pages, installable et utilisable hors ligne |
| Windows | Rust (Tauri 2) | installateur `.exe` |
| Android | Rust (Tauri 2) | `.apk` |

```
www/                  l'appli (index.html), le manifest, le service worker, les icônes
src-tauri/            le programme Rust qui affiche www/ sur Windows et Android
scripts/              serveur de test et dessin des icônes
.github/workflows/    déploiement du site et fabrication de l'APK par GitHub
cle-android/          ta clé de signature Android (privée, non envoyée sur GitHub)
```

Toutes les commandes se tapent dans **PowerShell**, dans le dossier du projet. Après une installation avec `winget`, ferme puis rouvre PowerShell.

## 0. Préparer le PC (une seule fois)

```powershell
winget install OpenJS.NodeJS.LTS
npm.cmd install
```

Pour le `.exe` et l'APK, il faut aussi Rust et les outils C++ de Microsoft (plusieurs Go) :

```powershell
winget install Microsoft.VisualStudio.2022.BuildTools --override "--wait --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended"
winget install Rustlang.Rustup
rustup default stable-msvc
```

> On écrit `npm.cmd` et non `npm`, car PowerShell bloque souvent les scripts `npm` par défaut.

## 1. Version web et PWA

```powershell
npm.cmd run start:web
```

Ouvre <http://localhost:8080>. Pour l'installer, il faut l'ouvrir depuis `localhost` ou depuis le site en `https` (étape 4) :

- **PC (Chrome, Edge)** : icône d'installation à droite de la barre d'adresse.
- **Android (Chrome)** : menu ⋮, puis « Ajouter à l'écran d'accueil ».
- **iPhone (Safari)** : bouton Partager, puis « Sur l'écran d'accueil ».

## 2. Cours de bourse

Les cours viennent de [Finnhub](https://finnhub.io). L'offre gratuite permet 60 appels par minute sur les actions américaines.

1. Crée un compte gratuit sur <https://finnhub.io/register> et copie ta clé.
2. Dans l'appli : « Réglages et sauvegarde », colle la clé, puis « Enregistrer ».
3. En ajoutant un investissement, remplis le « Symbole boursier » (`NVDA` pour Nvidia et `ANT` pour Anthropic sont remplis tout seuls ; pour les autres, l'appli propose des symboles).

La valeur affichée est une **estimation** : elle part du cours lu au moment où tu ajoutes l'investissement, sans les frais. Ajoute donc l'investissement juste après l'achat. Si aucun cours n'a pu être lu dans les 5 minutes, seul le cours est affiché. Les cours ne modifient jamais les soldes : seul le montant « Revendu » compte.

La clé reste sur l'appareil. Il faut la saisir une fois sur chacun. Ne l'écris jamais dans le code, car il est public.

## 3. Windows : installateur .exe

```powershell
npm.cmd run build:win
```

La première compilation prend plusieurs minutes. Le fichier se trouve ensuite dans :

```
src-tauri\target\release\bundle\nsis\Mes gains en bourse_1.0.0_x64-setup.exe
```

Comme il n'est pas signé (un certificat est payant), Windows peut afficher « Windows a protégé votre ordinateur » : clique sur « Informations complémentaires », puis « Exécuter quand même ».

Pour tester sans créer d'installateur : `npm.cmd run start:win`

## 4. Déployer sur GitHub Pages

1. Connecte-toi à GitHub avec le compte **thomouts14**, puis crée un dépôt nommé `mes-gains-en-bourse` sur <https://github.com/new>. Laisse-le vide (sans README). Avec un compte gratuit, il doit être **public**. Tes montants n'y sont pas : ils restent sur tes appareils.
2. Dans le dépôt : **Settings > Pages > Source**, choisis **GitHub Actions**.
3. Envoie le projet. Le dépôt Git est déjà préparé sur ce PC :

```powershell
git push -u origin main
```

Une fenêtre de connexion s'ouvre la première fois : choisis le compte **thomouts14**.

Le site est en ligne après une ou deux minutes sur `https://thomouts14.github.io/mes-gains-en-bourse/`. Ensuite, chaque envoi le met à jour :

```powershell
git add .
git commit -m "Description du changement"
git push
```

## 5. Android : APK

Deux façons de faire : laisser GitHub le fabriquer (rien à installer), ou le compiler sur ton PC.

### APK fabriqué par GitHub (le plus simple)

Une seule fois, après l'étape 4, donne ta clé de signature à GitHub :

1. Copie-la :

   ```powershell
   Get-Content cle-android\secret-a-coller.txt | Set-Clipboard
   ```

2. Dans le dépôt : **Settings > Secrets and variables > Actions > New repository secret**. Nom : `ANDROID_DEBUG_KEYSTORE`. Valeur : colle la clé.

Ensuite, à chaque fois que tu veux un APK :

1. Onglet **Actions > Fabriquer l'APK Android > Run workflow**.
2. Quand c'est terminé, ouvre l'exécution et télécharge `mes-gains-en-bourse.apk` en bas de page, dans **Artifacts**. Il faut être connecté à GitHub.

> **Garde une copie du dossier `cle-android`** (clé USB, Drive privé). Il n'est pas envoyé sur GitHub. Avec une autre clé, Android refuse la mise à jour : il faudrait désinstaller l'appli, ce qui efface ses données.

### Compiler sur ton PC : à installer avant (une seule fois)

1. **Android Studio**, qui contient le JDK :

   ```powershell
   winget install Google.AndroidStudio
   ```

2. Ouvre Android Studio, laisse l'assistant installer le SDK et accepte les licences. Puis, dans **More Actions > SDK Manager > SDK Tools**, coche :
   - Android SDK Build-Tools
   - Android SDK Command-line Tools
   - Android SDK Platform-Tools
   - NDK (Side by side)

3. Déclare les emplacements, puis rouvre PowerShell :

   ```powershell
   [Environment]::SetEnvironmentVariable("JAVA_HOME", "C:\Program Files\Android\Android Studio\jbr", "User")
   [Environment]::SetEnvironmentVariable("ANDROID_HOME", "$env:LocalAppData\Android\Sdk", "User")
   $ndk = (Get-ChildItem "$env:LocalAppData\Android\Sdk\ndk" | Sort-Object { [version]$_.Name } | Select-Object -Last 1).FullName
   [Environment]::SetEnvironmentVariable("NDK_HOME", $ndk, "User")
   ```

4. Ajoute la cible Android à Rust :

   ```powershell
   rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
   ```

5. Active le **mode développeur** de Windows (cherche « mode développeur » dans les Paramètres). Tauri en a besoin pour créer des liens symboliques.

6. Crée le projet Android dans `src-tauri\gen\android` :

   ```powershell
   npm.cmd run init:android
   ```

### Compiler sur ton PC : générer l'APK

Pour que cet APK puisse mettre à jour celui de GitHub, utilise la même clé (une seule fois, remplace la clé de debug existante) :

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\.android"
Copy-Item cle-android\debug.keystore "$env:USERPROFILE\.android\debug.keystore"
```

Puis :

```powershell
npm.cmd run build:android
```

L'APK de debug se trouve dans :

```
src-tauri\gen\android\app\build\outputs\apk\universal\debug\app-universal-debug.apk
```

Il convient aux téléphones 64 bits, donc à presque tous les modèles récents.

Avec Android Studio : `npx.cmd tauri android dev --open` ouvre le projet. Laisse la commande tourner, puis lance l'appli avec ▶.

### L'installer sur le téléphone

- **Sans câble** : envoie-toi le fichier `.apk` (Drive, e-mail…), ouvre-le sur le téléphone et autorise l'installation d'applis inconnues.
- **Avec un câble** : active le débogage USB sur le téléphone, puis :

  ```powershell
  & "$env:ANDROID_HOME\platform-tools\adb.exe" install -r src-tauri\gen\android\app\build\outputs\apk\universal\debug\app-universal-debug.apk
  ```

## Passer ses données du PC au téléphone

Chaque version (site, `.exe`, APK) garde ses propres données : rien n'est synchronisé tout seul. Utilise « Exporter » sur l'un et « Importer » sur l'autre. L'import **remplace** les données de l'appareil.

Vider les données du navigateur efface aussi celles de l'appli : exporte de temps en temps une sauvegarde.

## Comment les montants sont calculés

- Argent de maman = départ + moitié des gains − pertes
- Mes gains à moi = moitié des gains − dépensé − réinvesti
- Total sur Revolut = argent de maman + mes gains à moi
- Disponible = total + gains réinvestis − investissements en cours

Quand un gain ne se divise pas en deux, le centime restant va à maman.

## Modifier l'appli

- Tout est dans `www/index.html`. Relance ensuite `build:win` ou `build:android`. Pour le site, un `git push` suffit.
- Numéro de version : `version` dans `package.json`.
- Icônes : `npm.cmd run icones` après avoir modifié `scripts/generer-icones.js`.
