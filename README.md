# Assistant IA Canaclear — Closing en temps réel

Assistant de vente pour **Canaclear** (nettoyage de canapés, matelas, tapis et moquettes
en Haute-Savoie, Annemasse, Genève et alentours). Pendant un appel, l'agent décrit la
situation et reçoit en streaming une réponse prête à l'emploi au format :

1. **À dire au client** — la phrase mot pour mot
2. **Pourquoi ça marche** — la logique commerciale
3. **Prochaine étape** — la suite dans le processus de closing

Objectif : faire monter le ticket moyen de **150 → 200-250 CHF** et améliorer le taux
de conversion (upsells multi-pièces, anti-acariens, protection anti-taches, fermeture
par choix de créneau).

## Architecture

- **Backend** (`server.js`) : Express qui relaie les appels vers l'API Claude. La clé
  API reste **côté serveur** (jamais exposée au navigateur). Réponses en **streaming**
  (SSE) pour une latence minimale en appel.
- **Persona** (`prompt.js`) : le system prompt métier Canaclear, figé.
- **Frontend** (`public/`) : interface de chat en français, légère, sans dépendance.

## Démarrage

```bash
# 1. Installer les dépendances
npm install

# 2. Configurer la clé API
cp .env.example .env
#    puis éditer .env et renseigner ANTHROPIC_API_KEY

# 3. Lancer
npm start
```

Ouvrir http://localhost:3000

## Configuration

| Variable            | Défaut             | Rôle                                              |
| ------------------- | ------------------ | ------------------------------------------------- |
| `ANTHROPIC_API_KEY` | —                  | Clé API Anthropic (obligatoire)                   |
| `MODEL`             | `claude-opus-4-8`  | Modèle Claude. `claude-sonnet-4-6` = plus rapide  |
| `PORT`              | `3000`             | Port HTTP                                         |

Le modèle tourne sans « thinking » et en effort `low` pour des réponses rapides,
adaptées au temps réel d'un appel téléphonique.

## Personnaliser

- **Discours, tarifs, ton, upsells** : éditer `prompt.js`.
- **Suggestions rapides (chips)** : éditer la liste dans `public/index.html` et la
  fonction `reset` de `public/app.js`.
