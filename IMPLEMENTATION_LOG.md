# Echo — Journal d'implémentation

> Traçabilité complète de l'évolution du projet Echo lors de son implémentation.
> Chaque changement structurant doit être consigné ici avec date, scope et motivation.

---

## Convention

Format des entrées :

```
### [YYYY-MM-DD] — <Scope> — <Titre court>
**Type:** feature | fix | refactor | infra | docs | chore
**Composant:** web | backend | mobile | ios | android | desktop | shared | infra
**Résumé:** 1-2 phrases sur le changement et sa motivation.
**Fichiers clés:** liste des fichiers/dossiers impactés.
**Statut:** done | in-progress | blocked
```

---

## Vue d'ensemble des composants

| Composant | Techno | Dossier | Statut |
|---|---|---|---|
| Web (marketing + app) | Vue 3 + Vite + Tailwind | `web/` | — |
| Backend (API + WS) | Node.js 20 + Express + Socket.io | `backend/` | — |
| Mobile (iOS + Android) | Flutter 3.x | `mobile/` | — |
| iOS natif (Share + Widget) | Swift | `mobile/ios/` | — |
| Desktop (Win/Mac/Linux) | Electron 28+ | `desktop/` | — |

---

## Journal chronologique

### [2026-04-17] — projet — Bootstrap du repository
**Type:** infra
**Composant:** shared
**Résumé:** Création du fichier de suivi `IMPLEMENTATION_LOG.md` pour assurer la traçabilité de toutes les évolutions à venir.
**Fichiers clés:** `IMPLEMENTATION_LOG.md`
**Statut:** done

