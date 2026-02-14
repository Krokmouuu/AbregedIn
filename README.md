# AbrègedIn

Extension Chrome qui **abrège les posts LinkedIn trop longs** (souvent écrits avec ChatGPT). Un clic sur l’icône parchemin ouvre ChatGPT avec le prompt de résumé ; le message peut être envoyé automatiquement.

---

## Installer l’extension dans Google Chrome

### Méthode : charger l’extension non empaquetée

1. Ouvre **Google Chrome**.
2. Dans la barre d’adresse, tape :  
   **`chrome://extensions/`**  
   puis valide avec Entrée.
3. En haut à droite, active le **Mode développeur** (interrupteur).
4. Clique sur **« Charger l’extension non empaquetée »**.
5. Dans la fenêtre qui s’ouvre, sélectionne le **dossier** qui contient l’extension (le dossier **AbregedIn**, avec à l’intérieur `manifest.json`, `content.js`, etc.).
   - Exemple : `C:\Users\...\AbregedIn` (Windows) ou `/Users/.../AbregedIn` (Mac).
6. Clique sur **« Sélectionner un dossier »** (ou équivalent).

L’extension **AbrègedIn** apparaît dans la liste. Son icône est visible dans la barre d’outils Chrome (à côté de l’adresse).

### Réactiver ou recharger l’extension

- Si elle est **désactivée** : sur sa carte, clique sur le bouton pour la **réactiver**.
- Après une modification des fichiers : clique sur l’icône **Recharger** (⟳) sur la carte de l’extension.

---

## Utilisation

1. Connecte-toi à [chat.openai.com](https://chat.openai.com) dans Chrome.
2. Va sur [linkedin.com/feed](https://www.linkedin.com/feed/).
3. Sur les posts **longs** (plus de 400 caractères), une **icône parchemin** apparaît à gauche des trois points (⋮) en haut à droite du post.
4. Clique sur l’icône : un onglet **ChatGPT** s’ouvre au premier plan avec le prompt de résumé déjà rempli. Le message peut être envoyé automatiquement ; sinon, appuie sur **Entrée** pour l’envoyer.
5. Si une réponse est reçue, un résumé peut s’afficher dans une popup sur LinkedIn.

**Aucune clé API** : tout passe par ta session ChatGPT dans le navigateur.

---

## Fichiers de l’extension

| Fichier | Rôle |
|--------|------|
| `manifest.json` | Configuration de l’extension (Manifest V3) |
| `content.js` | Détection des posts longs, bouton parchemin, envoi du prompt |
| `content.css` | Style du bouton et de la popup |
| `background.js` | Ouvre l’onglet ChatGPT et relaie les messages |
| `popup.html` | Popup au clic sur l’icône de l’extension |
| `chatgpt-worker.js` | Sur ChatGPT : envoi automatique du message, récupération du résumé |
| `chatgpt-no-autofocus.js` | Sur ChatGPT : évite les conflits d’autofocus |
| `AbregedIn.png` | Icône de l’extension (16 / 48 / 128 px) |

---