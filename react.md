# Documentation Complète & Guide Approfondi React

> Guide de référence moderne pour maîtriser React : des mécanismes internes (*Virtual DOM, Fiber, Réconciliation*) aux architectures de production (*TypeScript, Custom Hooks, Context, Routage, Intégration API JWT*).

---

## Sommaire

1. [Introduction & Principes Fondamentaux](#1-introduction--principes-fondamentaux)
2. [Sous le Capot : Virtual DOM, Réconciliation & Architecture Fiber](#2-sous-le-capot--virtual-dom-réconciliation--architecture-fiber)
3. [Démarrage Rapide & Structure Moderne (Vite + TypeScript)](#3-démarrage-rapide--structure-moderne-vite--typescript)
4. [JSX en Profondeur](#4-jsx-en-profondeur)
5. [Composants & Props Avancés](#5-composants--props-avancés)
6. [L'État Local avec useState & Principes d'Immutabilité](#6-létat-local-avec-usestate--principes-dimmutabilité)
7. [Gestion des Événements & SyntheticEvent](#7-gestion-des-événements--syntheticevent)
8. [Rendu Conditionnel & Bonnes Pratiques](#8-rendu-conditionnel--bonnes-pratiques)
9. [Listes, Clés (`key`) & Optimisation du Diffing](#9-listes-clés-key--optimisation-du-diffing)
10. [Formulaires : Contrôlés, Non Contrôlés & Validation](#10-formulaires--contrôlés-non-contrôlés--validation)
11. [useEffect : Le Modèle Mental de Synchronisation](#11-useeffect--le-modèle-mental-de-synchronisation)
12. [Hooks de Performance : useMemo, useCallback & React.memo](#12-hooks-de-performance--usememo-usecallback--reactmemo)
13. [useRef & Manipulation Sécurisée du DOM](#13-useref--manipulation-sécurisée-du-dom)
14. [useReducer : Gestion d'État Complexe](#14-usereducer--gestion-détat-complexe)
15. [Hooks Concurrents Modernes (React 18+) : useTransition & useDeferredValue](#15-hooks-concurrents-modernes-react-18--usetransition--usedeferredvalue)
16. [Création de Hooks Personnalisés (Custom Hooks)](#16-création-de-hooks-personnalisés-custom-hooks)
17. [Context API & Gestion d'État Global](#17-context-api--gestion-détat-global)
18. [Routage avec React Router v6](#18-routage-avec-react-router-v6)
19. [Communication API & Intégration Backend Authentifié (JWT)](#19-communication-api--intégration-backend-authentifié-jwt)
20. [Gestion des Erreurs : Error Boundaries & Suspense](#20-gestion-des-erreurs--error-boundaries--suspense)
21. [Architecture de Projet, Bonnes Pratiques & Sécurité](#21-architecture-de-projet-bonnes-pratiques--sécurité)
22. [Aide-Mémoire & Questions Typiques d'Entretien](#22-aide-mémoire--questions-typiques-dentretien)

---

## 1. Introduction & Principes Fondamentaux

**React** est une bibliothèque JavaScript déclarative conçue par Meta pour concevoir des interfaces utilisateur interactives.

### 1.1. Les 3 Piliers de React

```
           ┌──────────────────────────────────────────────┐
           │              Flux Unidirectionnel             │
           │  (Données parent -> enfant via les props)    │
           └──────────────────────┬───────────────────────┘
                                  ▼
           ┌──────────────────────────────────────────────┐
           │            Architecture Composants           │
           │ (Découpage de l'UI en blocs isolés et purs)  │
           └──────────────────────┬───────────────────────┘
                                  ▼
           ┌──────────────────────────────────────────────┐
           │              Approche Déclarative            │
           │   UI = f(State) : on décrit le QUOI,         │
           │   React gère le COMMENT sur le DOM réel      │
           └──────────────────────────────────────────────┘
```

1. **Approche Déclarative vs Impérative** :
   - *Impératif (Vanilla JS)* : On donne des ordres pas à pas au navigateur (`document.createElement`, `element.appendChild`, `btn.classList.add('active')`).
   - *Déclaratif (React)* : On décrit l'état final désiré selon les données (`UI = f(state)`). Quand le `state` change, React calcule la vue automatiquement.
2. **Architecture par Composants** :
   - L'interface n'est plus une page monolithique, mais un arbre hiérarchique de composants indépendants, typés et réutilisables.
3. **Flux de Données Unidirectionnel (*Top-Down Data Flow*)** :
   - Les données descendent de haut en bas (parent $\rightarrow$ enfant) via les **props**.
   - Pour faire remonter une information, le parent transmet une **fonction de callback** que l'enfant exécute lors d'un événement.

---

## 2. Sous le Capot : Virtual DOM, Réconciliation & Architecture Fiber

Pour écrire du code React performant, il est indispensable de comprendre ce que React fait en coulisses.

### 2.1. Le Coût du DOM Réel vs Virtual DOM

Le DOM du navigateur (*Document Object Model*) est une structure C++ lourde. Une simple balise `HTMLDivElement` possède des centaines de propriétés. Modifier directement le DOM entraîne :
- Du **Reflow** (recalcul des dimensions et de la disposition géométrique de chaque élément).
- Du **Repaint** (redessin des pixels à l'écran).

**Le Virtual DOM (VDOM)** est une représentation mémoire légère (un simple arbre d'objets JavaScript purs) du DOM réel.

```
       [ Changement d'État (setState) ]
                      │
                      ▼
            [ Nouveau Virtual DOM ]
                      │
                      ▼ (Algorithme de Diffing)
       [ Comparaison avec l'Ancien Virtual DOM ]
                      │
                      ▼
     [ Calcul du patch minimal de modifications ]
                      │
                      ▼ (Commit Phase)
    [ Mise à jour groupée ciblée sur le DOM Réel ]
```

### 2.2. Les Deux Phases du Cycle de Vie React

React divise chaque mise à jour en deux phases distinctes :

1. **Phase de Rendu (*Render Phase*)** :
   - Pure et sans effets de bord.
   - React exécute la fonction de vos composants, génère le nouvel arbre VDOM et le compare à l'ancien via l'algorithme de **Réconciliation**.
   - Avec le moteur **React Fiber** (React 16+), cette phase est interruptible et peut être mise en pause ou priorisée (ex: transitions).
2. **Phase de Validation (*Commit Phase*)** :
   - Synchrone.
   - React applique les mutations calculées sur le DOM réel (`appendChild`, `removeAttribute`, etc.).
   - Il exécute ensuite les hooks d'effets (`useEffect`, `useLayoutEffect`).

---

## 3. Démarrage Rapide & Structure Moderne (Vite + TypeScript)

L'outil officiel recommandé par l'équipe React est **Vite** (rapide, basé sur ES Modules natifs et Rollup/esbuild).

### 3.1. Initialisation

```bash
# Création d'un projet React avec TypeScript
npm create vite@latest mon-app-react -- --template react-ts

cd mon-app-react
npm install
npm run dev
```

### 3.2. Arborescence Recommandée en Production

```
mon-app-react/
├── public/                 # Assets statiques non compilés (favicon, robots.txt)
├── src/
│   ├── assets/             # Images, icônes SVG, polices
│   ├── components/         # Composants d'interface génériques (Button, Modal, Input)
│   │   ├── Button/
│   │   │   ├── Button.tsx
│   │   │   ├── Button.module.css
│   │   │   └── Button.test.tsx
│   ├── context/            # Contextes React globaux (AuthContext, ThemeContext)
│   ├── hooks/              # Custom Hooks réutilisables (useAuth, useFetch)
│   ├── layouts/            # Gabarits de page (MainLayout, AuthLayout)
│   ├── pages/              # Composants associés à une route (Home, Login, Dashboard)
│   ├── services/           # Clients HTTP et appels API REST (api.ts, auth.service.ts)
│   ├── types/              # Déclarations et interfaces TypeScript globales
│   ├── utils/              # Fonctions pures d'aide (formattage, dates, validations)
│   ├── App.tsx             # Composant racine avec routeur et providers
│   ├── main.tsx            # Point d'entrée avec createRoot
│   └── index.css           # Styles globaux / reset CSS
├── index.html              # Fichier HTML hôte
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### 3.3. Le Point d'Entrée Moderne (`main.tsx`)

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

const container = document.getElementById('root');
if (!container) throw new Error('Élément racine #root introuvable.');

const root = createRoot(container);

root.render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

> **À quoi sert `<StrictMode>` ?**  
> Il s'agit d'un outil de développement qui exécute intentionnellement vos composants et effets **deux fois** pour détecter les effets de bord non nettoyés, les mutations directes et l'usage d'APIs dépréciées. Il n'a aucun impact en production.

---

## 4. JSX en Profondeur

**JSX (*JavaScript XML*)** est une extension syntaxique qui permet d'écrire des structures arborescentes similaires à HTML directement dans du code JavaScript / TypeScript.

### 4.1. Que devient le JSX après compilation ?

Le navigateur ne comprend pas le JSX. Des compilateurs comme Babel, SWC ou esbuild le transforment en JavaScript pur :

```tsx
// Votre code JSX :
const element = <h1 className="titre">Bonjour {nom}</h1>;

// Code JavaScript transpilé (React 17+ JSX Runtime) :
import { jsx as _jsx } from 'react/jsx-runtime';
const element = _jsx('h1', { className: 'titre', children: ['Bonjour ', nom] });
```

### 4.2. Règles et Pièges Fondamentaux

1. **Un seul parent racine ou un Fragment** :  
   Une fonction JavaScript ne peut pas retourner plusieurs valeurs en même temps sans conteneur.
   ```tsx
   // Syntaxe raccourcie du Fragment React :
   return (
     <>
       <Header />
       <Main />
     </>
   );
   ```
2. **Propriétés réservées** :
   - `class` $\rightarrow$ `className`
   - `for` $\rightarrow$ `htmlFor`
   - Les styles en ligne prennent un objet JavaScript en camelCase :
     ```tsx
     <div style={{ backgroundColor: '#1e293b', padding: '1rem', borderRadius: 8 }}>
     ```
3. **Piège du `&&` avec le chiffre `0`** :
   ```tsx
   // ❌ DANGER : Si totalArticles vaut 0, React affiche le chiffre "0" à l'écran !
   {totalArticles && <Badge count={totalArticles} />}

   // ✅ CORRECT : Forcer un booléen strict
   {totalArticles > 0 && <Badge count={totalArticles} />}
   {Boolean(totalArticles) && <Badge count={totalArticles} />}
   ```

---

## 5. Composants & Props Avancés

### 5.1. Typage Professionnel des Props (TypeScript)

Un composant fonctionnel prend un objet `props` en paramètre unique et retourne un nœud React (`JSX.Element` ou `ReactNode`).

```tsx
import type { ReactNode } from 'react';

interface CardProps {
  title: string;
  subtitle?: string;              // Prop optionnelle
  variant?: 'primary' | 'muted';  // Union de chaînes strictes
  children: ReactNode;            // Tout contenu imbriqué valide
  onAction?: (id: string) => void;// Fonction de rappel
}

export function Card({
  title,
  subtitle = 'Par défaut',
  variant = 'primary',
  children,
  onAction,
}: CardProps) {
  return (
    <article className={`card card--${variant}`}>
      <header>
        <h3>{title}</h3>
        <p className="subtitle">{subtitle}</p>
      </header>
      <div className="card__body">{children}</div>
      {onAction && (
        <footer>
          <button onClick={() => onAction(title)}>Sélectionner</button>
        </footer>
      )}
    </article>
  );
}
```

### 5.2. Composition vs Héritage

En React, on n'hérite jamais d'une classe composant. On utilise la **composition** grâce à la prop `children` ou des *slots* nommés :

```tsx
interface ModalLayoutProps {
  header: ReactNode;
  body: ReactNode;
  footer: ReactNode;
}

export function ModalLayout({ header, body, footer }: ModalLayoutProps) {
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="modal__header">{header}</div>
        <div className="modal__body">{body}</div>
        <div className="modal__footer">{footer}</div>
      </div>
    </div>
  );
}
```

---

## 6. L'État Local avec useState & Principes d'Immutabilité

Le `state` représente les données dynamiques d'un composant dont l'évolution doit provoquer un nouveau rendu visuel.

### 6.1. La Règle d'Or : L'Immutabilité Absolue

React compare les états précédents et suivants via une égalité de référence (`Object.is(prev, next)`). **Si vous mutez un objet ou un tableau directement, sa référence mémoire ne change pas et React ignore la mise à jour !**

```tsx
// ❌ MUTATION DIRECTE (Interdite) :
const [user, setUser] = useState({ name: 'Awa', scores: [10, 15] });
user.name = 'Aminata'; // React ne sait pas que l'objet a changé !
setUser(user);         // Aucun re-render car référence identique.

// ✅ CLONAGE IMMUABLE (Recommandé) :
setUser(prev => ({
  ...prev,
  name: 'Aminata',
  scores: [...prev.scores, 18],
}));
```

### 6.2. La Forme Fonctionnelle du Setter

Lorsque le nouvel état dépend de l'état précédent, utilisez impérativement une fonction `prev => next`. Cela protège votre logique contre les fermetures lexicales périmées (*stale closures*) et le regroupement par lots (*batching*) :

```tsx
function Counter() {
  const [count, setCount] = useState(0);

  const incrementerTroisFois = () => {
    // ❌ Faux : count vaut toujours 0 dans cette exécution, résultat final = 1
    // setCount(count + 1);
    // setCount(count + 1);
    // setCount(count + 1);

    // ✅ Correct : chaque appel reçoit la valeur fraîchement calculée, résultat final = 3
    setCount(prev => prev + 1);
    setCount(prev => prev + 1);
    setCount(prev => prev + 1);
  };

  return <button onClick={incrementerTroisFois}>+3 (Total : {count})</button>;
}
```

### 6.3. Initialisation Paresseuse (*Lazy Initialization*)

Si la valeur initiale de votre état nécessite un calcul coûteux (lecture de `localStorage`, décodage JSON), passez une fonction anonyme à `useState` pour que le calcul ne soit exécuté **qu'une seule fois au montage** :

```tsx
// ❌ Mauvais : localStorage.getItem est appelé à chaque re-render
const [token, setToken] = useState(localStorage.getItem('access_token'));

// ✅ Recommandé : la fonction n'est exécutée qu'au montage
const [token, setToken] = useState(() => localStorage.getItem('access_token'));
```

---

## 7. Gestion des Événements & SyntheticEvent

React enveloppe les événements natifs du navigateur dans une instance de **`SyntheticEvent`**. Cela garantit que les événements se comportent de manière strictement identique sur tous les navigateurs (Chrome, Safari, Firefox, Edge).

### 7.1. Typage des Événements en TypeScript

```tsx
export function SearchBar() {
  const [query, setQuery] = useState('');

  // Typage strict de l'événement de saisie
  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value);
  };

  // Typage de la soumission de formulaire
  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault(); // Annule le rechargement HTTP de la page
    console.log('Recherche envoyée :', query);
  };

  return (
    <form onSubmit={handleFormSubmit}>
      <input
        type="text"
        value={query}
        onChange={handleInputChange}
        placeholder="Rechercher un cours..."
      />
      <button type="submit">Rechercher</button>
    </form>
  );
}
```

---

## 8. Rendu Conditionnel & Bonnes Pratiques

Il existe 4 façons élégantes de conditionner l'affichage d'un élément selon l'état :

```tsx
interface UserGreetingProps {
  isLoading: boolean;
  user: { name: string; role: 'admin' | 'teacher' | 'learner' } | null;
}

export function UserGreeting({ isLoading, user }: UserGreetingProps) {
  // 1. Retour anticipé (Early Return) pour le chargement ou les erreurs
  if (isLoading) {
    return <div className="spinner">Chargement en cours...</div>;
  }

  // 2. Early return si l'utilisateur est absent
  if (!user) {
    return <button onClick={() => window.location.href = '/login'}>Se connecter</button>;
  }

  // 3. Opérateur ternaire pour alterner entre deux composants
  // 4. Opérateur logique && pour afficher un bloc supplémentaire si la condition est vraie
  return (
    <div className="user-banner">
      <h2>Bienvenue, {user.name} !</h2>
      {user.role === 'admin' ? (
        <span className="badge badge--danger">Espace Administrateur</span>
      ) : (
        <span className="badge badge--info">Espace Membre</span>
      )}

      {user.role === 'teacher' && (
        <button className="btn-primary">Créer un nouveau module</button>
      )}
    </div>
  );
}
```

---

## 9. Listes, Clés (`key`) & Optimisation du Diffing

### 9.1. Pourquoi la prop `key` est-elle capitale ?

Quand une liste est modifiée (ajout, suppression, inversion), React doit savoir quels éléments du DOM ont bougé pour ne pas tous les détruire et recréer.

```tsx
// ❌ DANGEREUX : Utiliser l'index du tableau
{cours.map((c, index) => (
  <CourseItem key={index} data={c} />
))}

// ✅ INDISPENSABLE : Utiliser un identifiant unique et stable
{cours.map(c => (
  <CourseItem key={c.id} data={c} />
))}
```

> **Pourquoi l'index est une mauvaise idée ?**  
> Si vous supprimez le premier élément d'une liste de 10 éléments en utilisant l'index comme clé, le 2ème élément prend l'index 0, le 3ème prend l'index 1, etc. React croit alors que chaque élément a été modifié, ce qui provoque des bugs visuels majeurs sur les champs de formulaire (`<input>`) et détruit les performances.

---

## 10. Formulaires : Contrôlés, Non Contrôlés & Validation

### 10.1. Composant Contrôlé (Recommandé en standard)

La valeur du champ provient exclusivement du state React (*Single Source of Truth*).

```tsx
import { useState } from 'react';

interface CourseFormState {
  title: string;
  category: string;
  isPublished: boolean;
}

export function CreateCourseForm({ onSubmit }: { onSubmit: (data: CourseFormState) => void }) {
  const [form, setForm] = useState<CourseFormState>({
    title: '',
    category: 'dev',
    isPublished: false,
  });

  const [error, setError] = useState<string | null>(null);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    setForm(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.title.trim().length < 3) {
      setError('Le titre doit comporter au moins 3 caractères.');
      return;
    }
    setError(null);
    onSubmit(form);
  };

  return (
    <form onSubmit={handleSubmit} className="form-stack">
      {error && <div className="alert-error">{error}</div>}

      <label>
        Titre du cours :
        <input
          name="title"
          value={form.title}
          onChange={handleChange}
          placeholder="Ex: Maîtriser TypeScript"
        />
      </label>

      <label>
        Catégorie :
        <select name="category" value={form.category} onChange={handleChange}>
          <option value="dev">Développement</option>
          <option value="security">Sécurité</option>
          <option value="database">Bases de données</option>
        </select>
      </label>

      <label className="checkbox-row">
        <input
          type="checkbox"
          name="isPublished"
          checked={form.isPublished}
          onChange={handleChange}
        />
        Publier immédiatement
      </label>

      <button type="submit">Enregistrer le cours</button>
    </form>
  );
}
```

---

## 11. useEffect : Le Modèle Mental de Synchronisation

`useEffect` est souvent le hook le plus mal compris. **Il ne s'agit pas de reproduire les cycles de vie de classe (`componentDidMount`, `componentDidUpdate`), mais de synchroniser votre composant avec un système externe** (API REST, WebSockets, LocalStorage, Minuteur).

```
         ┌────────────────────────────────────────────────────────┐
         │                  Rendu du Composant                    │
         └───────────────────────────┬────────────────────────────┘
                                     │
                                     ▼
         ┌────────────────────────────────────────────────────────┐
         │                Mise à jour visuelle du DOM             │
         └───────────────────────────┬────────────────────────────┘
                                     │
                                     ▼
         ┌────────────────────────────────────────────────────────┐
         │         Exécution asynchrone de useEffect              │
         │  (Nettoyage précédent -> Exécution de la nouvelle fn)  │
         └────────────────────────────────────────────────────────┘
```

### 11.1. Les Trois Variantes du Tableau de Dépendances

```tsx
// 1. Sans tableau : s'exécute APRÈS CHAQUE RENDU (Attention aux boucles infinies !)
useEffect(() => {
  console.log('Composant re-rendu');
});

// 2. Tableau vide [] : s'exécute UNE SEULE FOIS après le premier affichage (montage)
useEffect(() => {
  console.log('Composant inséré dans le DOM');
}, []);

// 3. Avec dépendances [id, filter] : s'exécute au montage, puis UNIQUEMENT si id ou filter change
useEffect(() => {
  chargerCours(id, filter);
}, [id, filter]);
```

### 11.2. La Fonction de Nettoyage (*Cleanup Function*)

La fonction retournée par `useEffect` est exécutée :
1. **Avant chaque ré-exécution** de l'effet avec de nouvelles valeurs.
2. **Au démontage complet** du composant pour éviter les fuites de mémoire.

```tsx
useEffect(() => {
  const controller = new AbortController();

  async function fetchDetails() {
    try {
      const res = await fetch(`/api/courses/${courseId}`, {
        signal: controller.signal, // Permet d'annuler la requête si l'utilisateur change de page
      });
      const json = await res.json();
      setData(json);
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        setError(err.message);
      }
    }
  }

  fetchDetails();

  // NETTOYAGE : annule la requête HTTP en vol
  return () => {
    controller.abort();
  };
}, [courseId]);
```

---

## 12. Hooks de Performance : useMemo, useCallback & React.memo

L'optimisation prématurée est la source de nombreux bugs. N'utilisez ces outils que lorsqu'un profilage avec les *React DevTools* montre un problème réel de saccade ou de latence.

### 12.1. Tableau Comparatif

| Outil | Ce qu'il mémorise | Cas d'usage typique |
|---|---|---|
| **`React.memo`** | Le composant lui-même | Évite de re-rendre un composant enfant si ses `props` n'ont pas changé. |
| **`useMemo`** | Le **résultat** d'une fonction | Évite de recalculer un filtre ou un tri lourd sur une liste de milliers d'éléments. |
| **`useCallback`** | L'**instance** d'une fonction | Évite de recréer une fonction à chaque rendu pour stabiliser les props d'un composant enfant enveloppé dans `React.memo`. |

### 12.2. Exemple Concret d'Optimisation

```tsx
import { useState, useMemo, useCallback, memo } from 'react';

// Composant enfant mémorisé : ne se re-rendra QUE si onSelect change de référence
const StudentRow = memo(function StudentRow({
  name,
  onSelect,
}: {
  name: string;
  onSelect: (name: string) => void;
}) {
  console.log(`Rendu de la ligne : ${name}`);
  return (
    <div className="row">
      <span>{name}</span>
      <button onClick={() => onSelect(name)}>Choisir</button>
    </div>
  );
});

export function StudentDirectory({ students }: { students: string[] }) {
  const [filter, setFilter] = useState('');
  const [darkTheme, setDarkTheme] = useState(false);

  // 1. useMemo : évite de refiltrer la liste quand on change seulement de thème
  const filteredStudents = useMemo(() => {
    console.log('Filtrage lourd en cours...');
    return students.filter(s => s.toLowerCase().includes(filter.toLowerCase()));
  }, [students, filter]);

  // 2. useCallback : conserve la même référence de fonction entre les rendus
  const handleSelect = useCallback((selectedName: string) => {
    alert(`Étudiant sélectionné : ${selectedName}`);
  }, []);

  return (
    <div className={darkTheme ? 'theme-dark' : 'theme-light'}>
      <button onClick={() => setDarkTheme(prev => !prev)}>Changer de thème</button>
      <input
        value={filter}
        onChange={e => setFilter(e.target.value)}
        placeholder="Filtrer..."
      />

      {filteredStudents.map(student => (
        <StudentRow key={student} name={student} onSelect={handleSelect} />
      ))}
    </div>
  );
}
```

---

## 13. useRef & Manipulation Sécurisée du DOM

`useRef` retourne un objet muable `{ current: initialValue }` qui persiste durant toute la vie du composant.

### 13.1. Deux Usages Essentiels

1. **Accéder à un nœud réel du DOM** (focus, mesure de taille, défilement, lecteur multimédia).
2. **Garder une valeur qui ne déclenche PAS de re-render** lorsqu'elle change (ID d'un timer `setInterval`, compteur de clics technique).

```tsx
import { useRef, useEffect } from 'react';

export function AutoFocusInput() {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const renderCount = useRef<number>(0);

  // Ce compteur s'incrémente sans déclencher de boucle infinie de rendus !
  renderCount.current += 1;

  useEffect(() => {
    // Focus automatique sur l'élément DOM au montage
    inputRef.current?.focus();
  }, []);

  return (
    <div>
      <input ref={inputRef} placeholder="Je prends le focus automatiquement" />
      <p>Nombre de rendus du composant : {renderCount.current}</p>
    </div>
  );
}
```

---

## 14. useReducer : Gestion d'État Complexe

Lorsque plusieurs sous-valeurs de l'état évoluent ensemble ou selon des règles métier strictes, `useReducer` sépare la logique de mise à jour (*le Reducer*) de l'affichage.

```tsx
import { useReducer } from 'react';

interface CartState {
  items: { id: string; name: string; price: number }[];
  total: number;
}

type CartAction =
  | { type: 'ADD_ITEM'; payload: { id: string; name: string; price: number } }
  | { type: 'REMOVE_ITEM'; payload: { id: string } }
  | { type: 'CLEAR' };

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case 'ADD_ITEM': {
      const nextItems = [...state.items, action.payload];
      return {
        items: nextItems,
        total: nextItems.reduce((acc, item) => acc + item.price, 0),
      };
    }
    case 'REMOVE_ITEM': {
      const nextItems = state.items.filter(item => item.id !== action.payload.id);
      return {
        items: nextItems,
        total: nextItems.reduce((acc, item) => acc + item.price, 0),
      };
    }
    case 'CLEAR':
      return { items: [], total: 0 };
    default:
      return state;
  }
}

export function ShoppingCart() {
  const [state, dispatch] = useReducer(cartReducer, { items: [], total: 0 });

  return (
    <div>
      <h3>Panier ({state.items.length} articles) - Total : {state.total} FCFA</h3>
      <button
        onClick={() =>
          dispatch({
            type: 'ADD_ITEM',
            payload: { id: 'c1', name: 'Module TypeScript', price: 25000 },
          })
        }
      >
        Ajouter Module
      </button>
      <button onClick={() => dispatch({ type: 'CLEAR' })}>Vider</button>
    </div>
  );
}
```

---

## 15. Hooks Concurrents Modernes (React 18+) : useTransition & useDeferredValue

Dans une application riche, certaines actions doivent être instantanées (taper dans un champ de texte), tandis que d'autres peuvent prendre quelques millisecondes sans bloquer l'UI (filtrer un tableau de 10 000 lignes).

### `useTransition`

`useTransition` permet d'indiquer à React qu'une mise à jour d'état est **non urgente** (*transition*). Si l'utilisateur continue de taper, React met en pause le rendu lourd pour privilégier la saisie.

```tsx
import { useState, useTransition } from 'react';

export function SearchFilterList({ allItems }: { allItems: string[] }) {
  const [query, setQuery] = useState('');
  const [filteredList, setFilteredList] = useState(allItems);
  const [isPending, startTransition] = useTransition();

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    // 1. Mise à jour urgente : l'input reste réactif et fluide
    setQuery(val);

    // 2. Mise à jour non prioritaire : React peut l'interrompre si l'utilisateur re-tape
    startTransition(() => {
      setFilteredList(allItems.filter(item => item.includes(val)));
    });
  };

  return (
    <div>
      <input value={query} onChange={handleSearch} placeholder="Recherche rapide..." />
      {isPending && <span className="loader">Mise à jour de la liste...</span>}
      <ul>
        {filteredList.map(item => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
```

---

## 16. Création de Hooks Personnalisés (Custom Hooks)

Un **Custom Hook** est une fonction TypeScript dont le nom commence obligatoirement par `use` et qui encapsule une logique réutilisable en combinant d'autres hooks.

### Exemple : `useDebounce` (Indispensable pour les barres de recherche API)

```tsx
import { useState, useEffect } from 'react';

export function useDebounce<T>(value: T, delayMs: number = 300): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delayMs);

    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debouncedValue;
}
```

*Utilisation :*
```tsx
const [search, setSearch] = useState('');
const debouncedSearch = useDebounce(search, 500);

// Cet effet ne sera exécuté que 500ms après la dernière frappe de touche !
useEffect(() => {
  if (debouncedSearch) {
    api.searchCourses(debouncedSearch);
  }
}, [debouncedSearch]);
```

---

## 17. Context API & Gestion d'État Global

Le Context permet de rendre des données accessibles à tout un sous-arbre de composants sans devoir faire passer des props de niveau en niveau (*Prop Drilling*).

### Le Pattern "State + Dispatch Provider" Sécurisé

```tsx
import { createContext, useContext, useState, type ReactNode } from 'react';

interface ThemeContextType {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

// Hook consommateur avec garde de sécurité TypeScript
export function useTheme(): ThemeContextType {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme doit obligatoirement être utilisé à l’intérieur d’un ThemeProvider');
  }
  return context;
}
```

---

## 18. Routage avec React Router v6

### 18.1. Configuration de l'Application

```tsx
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Layout principal avec barre de navigation
function MainLayout() {
  return (
    <div className="layout">
      <nav className="navbar">
        <a href="/">Accueil</a>
        <a href="/courses">Catalogue</a>
      </nav>
      <main className="content">
        <Outlet /> {/* Point d'injection des sous-routes */}
      </main>
    </div>
  );
}

// Protection de route selon le rôle (RBAC)
function ProtectedRoute({ allowedRoles }: { allowedRoles?: string[] }) {
  const { user, isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Routes privées */}
          <Route element={<ProtectedRoute allowedRoles={['admin', 'teacher']} />}>
            <Route path="/courses/manage" element={<ManageCoursesPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
```

---

## 19. Communication API & Intégration Backend Authentifié (JWT)

Voici le modèle de référence complet pour connecter votre application React avec notre backend **Node.js / Express** (gestion de l'authentification Bearer Token, cookies et gestion des erreurs).

### 19.1. Client API avec Intercepteur de Token

```tsx
// src/services/apiClient.ts
const BASE_URL = 'http://localhost:3000/api';

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('access_token');

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const json = await response.json();

  if (!response.ok || !json.success) {
    throw new Error(json.error?.message || 'Une erreur est survenue sur le serveur.');
  }

  return json.data;
}
```

### 19.2. Exemple Pratique : Inscription Groupée (`POST /test/courses/:idcours/enrols`)

```tsx
import { useState } from 'react';
import { apiRequest } from '../services/apiClient';

interface BulkEnrollResponse {
  message: string;
}

export function BulkEnrollComponent({ courseId }: { courseId: string }) {
  const [studentIdsText, setStudentIdsText] = useState('');
  const [loading, setLoading] = useState(false);
  const [resultMessage, setResultMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResultMessage(null);
    setErrorMessage(null);

    // Découpage des UUID saisis ligne par ligne
    const etudiants = studentIdsText
      .split('\n')
      .map(id => id.trim())
      .filter(id => id.length > 0);

    try {
      const data = await apiRequest<BulkEnrollResponse>(
        `/test/courses/${courseId}/enrols`,
        {
          method: 'POST',
          body: JSON.stringify({
            idcours: courseId,
            etudiants,
          }),
        }
      );
      setResultMessage(data.message);
      setStudentIdsText('');
    } catch (err: any) {
      setErrorMessage(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="card-box">
      <h3>Inscrire des étudiants en masse</h3>
      <form onSubmit={handleSubmit}>
        <label>
          Identifiants des étudiants (un UUID par ligne) :
          <textarea
            rows={5}
            value={studentIdsText}
            onChange={e => setStudentIdsText(e.target.value)}
            placeholder="a0000000-0000-4000-8000-000000000001&#10;a0000000-0000-4000-8000-000000000002"
            required
          />
        </label>

        <button type="submit" disabled={loading}>
          {loading ? 'Inscription en cours...' : 'Valider les inscriptions'}
        </button>
      </form>

      {resultMessage && <div className="alert alert--success">{resultMessage}</div>}
      {errorMessage && <div className="alert alert--error">{errorMessage}</div>}
    </div>
  );
}
```

---

## 20. Gestion des Erreurs : Error Boundaries & Suspense

### 20.1. Error Boundary

Si une erreur JavaScript survient lors du rendu d'un composant, React démonte l'arbre entier par défaut (page blanche). Un **Error Boundary** intercepte ces plantages pour afficher une interface de secours conviviale sans bloquer toute l'application.

```tsx
import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  fallback?: ReactNode;
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Erreur interceptée par ErrorBoundary :', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        this.props.fallback || (
          <div className="error-fallback">
            <h2>Oups, une erreur inattendue est survenue.</h2>
            <p>{this.state.error?.message}</p>
            <button onClick={() => window.location.reload()}>Recharger la page</button>
          </div>
        )
      );
    }
    return this.props.children;
  }
}
```

---

## 21. Architecture de Projet, Bonnes Pratiques & Sécurité

### 21.1. Les Bonnes Pratiques Clés

1. **Règle de Responsabilité Unique (*SRP*)** : Un composant ne doit avoir qu'une seule raison de changer. Découpez les gros fichiers dépassant 150 lignes.
2. **Garder le State au plus près du besoin** : Ne mettez pas tout dans un contexte global si seule une modale utilise cette donnée.
3. **Sécurité & Protection XSS** :
   - React échappe par défaut toutes les variables insérées via `{variable}`.
   - N'utilisez `dangerouslySetInnerHTML` que si le HTML a été assaini au préalable avec une bibliothèque comme **DOMPurify**.
4. **Secrets et Variables d'Environnement** :
   - Toutes les variables débutant par `VITE_` dans votre fichier `.env` sont injectées dans le code JavaScript client et sont **publiques**.
   - Ne placez **JAMAIS** de clés privées, secrets JWT ou mots de passe de base de données dans votre code React !

---

## 22. Aide-Mémoire & Questions Typiques d'Entretien

### Questions Fréquentes d'Entretien Technique

#### 1. Quelle est la différence essentielle entre `state` et `props` ?
- Les **props** sont passées par le composant parent (comme des arguments de fonction), elles sont **en lecture seule** (immuables pour l'enfant).
- Le **state** est interne au composant (comme des variables locales), géré par lui-même via `useState` ou `useReducer`, et son changement provoque un nouveau rendu.

#### 2. Pourquoi ne doit-on jamais modifier le state directement ?
Parce que React surveille les changements par comparaison de références d'objets (`prev !== next`). Si vous mutez l'objet en place, la référence reste identique, la réconciliation ne détecte aucun changement et l'interface graphique ne s'actualise pas.

#### 3. Pourquoi les Hooks doivent-ils toujours être appelés au niveau racine ?
React mémorise les valeurs des hooks sous forme d'une **liste chaînée interne indexée par leur ordre d'appel**. Si un hook est placé dans une condition (`if`) ou une boucle, l'ordre d'appel change d'un rendu à l'autre, ce qui désynchronise complètement la mémoire interne de React.

#### 4. Que fait `useEffect` lorsque son tableau de dépendances est omis vs vide (`[]`) ?
- **Omis (`useEffect(fn)`)** : Exécuté après **chaque** rendu du composant.
- **Vide (`useEffect(fn, [])`)** : Exécuté **uniquement au montage** initial du composant.

---

*Documentation mise à jour pour React 18+ / React 19 avec support TypeScript complet.*
