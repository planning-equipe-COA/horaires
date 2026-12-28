# Planning COA (ex « Mes Horaires »)

Nom affiché : **« Planning PCE »** depuis le 4 déc. 2026 (demandé ; avant « Planning COA ») : titre, écran d'accueil, manifest,
impressions, partages, notifications d'essai. Restent inchangés : préfixe interne `mh_`, PRODID `.ics` « Mes Horaires », marque
`app: 'planning-coa'` des sauvegardes de notes, adresse /horaires/, organisation GitHub, relais `notif/worker.js` (repollé à la main),
et la mention « Planning COA » de la carte Alertes (libellé affiché par la Boîte à outils, autre appli).

Appli web statique (installable sur l'écran d'accueil) : un agent dépose le tableau de service
Excel de l'équipe ; le planning est gardé sur le téléphone et affiché dans le **calendrier de
l'appli** (écran principal). L'export `.ics` vers l'agenda du téléphone reste en option.
L'utilisateur échange en français. En ligne : https://planning-equipe-coa.github.io/horaires/
(GitHub Pages, branche `main`, racine) — un `git push` sur `main` met en ligne en ~1 min.

## Fichiers
- `core.js` — logique pure, module UMD : lecture de la grille (`parseMatrix`, `sheetToMatrix`),
  codes par défaut (`DEFAULT_CODES`), événements (`buildEvents`), export (`buildICS`).
- `app.js` — interface (IIFE), réglages dans localStorage (`mh_codes`, `mh_codes_v`, `mh_name`,
  `mh_plan`, `mh_tab`, `mh_leave`). **`mh_name` = l'utilisateur (« Je suis »)** : choisi seulement à l'accueil ou dans
  Réglages → « 👤 Je suis » (`#meName`). Regarder le planning d'un collègue (`#calAgent`) ne le change JAMAIS
  (avant nov. 2026 il suivait le dernier planning consulté : numéro ou envois risquaient de partir au nom
  d'un collègue). Aucun nom n'est choisi tout seul à l'import.
- `index.html`, `style.css` — UI mobile d'abord, mode sombre. Thème au choix (Réglages → « Affichage » : Auto / Clair /
  Sombre, `mh_theme` → `html[data-theme]`, appliqué par un petit script dans le `<head>` avant le CSS ; Auto = suit
  le téléphone). Les couleurs sombres sont écrites deux fois dans style.css (media query + `[data-theme="dark"]`).
  **Taille du texte** (Réglages → Affichage : Normale / Grande / Très grande, `mh_text` → `html[data-text="l|xl"]`, appliqué
  dans le `<head>` comme le thème) : `zoom` 1,12 / 1,25 sur `body` (tout s'agrandit, la mise en page se recalcule ; remis à 1
  à l'impression). **Mode d'emploi** (dernière carte de Réglages, `#helpDetails`, texte statique dans index.html, `#helpBody`) :
  installer, rejoindre, Je suis, lire, modifications, permutations, autres fonctions, envoyer un planning, souci ;
  « Imprimer / PDF » = une page A4 (`.pr-help`). À tenir à jour quand une fonction change.
  Carte « Sauvegarde des notes » (ex « Mes notes », renommée : on croyait y écrire les notes ; elles s'écrivent dans
  le détail d'un jour).
  **Pas d'emoji dans l'interface** (choix de l'utilisateur, nov. 2026 : « plus pro ») : icônes au trait en
  `<symbol id="i-…">` en tête de `index.html` (phone, msg, cal, users, user, key, signal, bell, euro, clock, note,
  flag, star, mail, swap, trash, send, lock, alert, clip, share, download, upload, palette, sparkle, edit), utilisées
  par `<svg class="ic"><use href="#i-…"/></svg>` (dans app.js : `ICON('nom')`). Jamais d'icône dans un texte
  posé en `textContent`. Restent volontairement des emoji : les pastilles de couleur des titres de l'agenda
  du téléphone (🟤 Matin…, voir Couleurs) et les menus de couleur (un `<option>` ne peut pas contenir d'icône).
- `manifest.json`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` — ajout à l'écran d'accueil.
  Icône depuis le 3 déc. 2026 (choix de Raph) : trois pastilles **P C E** aux couleurs Matin / Soir / Nuit (marron, jaune,
  bleu) avec le trait des jours travaillés, sur fond bleu nuit dégradé (#16508f → #0a2a52). « M S N » écarté (se lisait
  comme la messagerie MSN) ; PCE = Poste de Coordination de l'Exploitation (l'appli est née pour les COA du PCE, des ROA
  l'utilisent aussi). Source SVG non versionnée : refaire si besoin depuis cette description. Changer l'icône = monter
  les `?v=` des PNG (index.html, manifest.json, sw.js) + celui de manifest.json ; sur un téléphone, l'icône déjà posée
  ne change qu'en retirant puis rajoutant l'appli à l'écran d'accueil.
- `sw.js` — **ouverture depuis la copie du téléphone** (instantané, même sans réseau). À chaque ouverture
  (et au retour sur l'appli, message `check` envoyé par la page, 60 s mini) il retélécharge tous les `FILES`
  en arrière-plan ; si un seul a changé, toute la copie est remplacée d'un coup et la page affiche le bandeau
  « ✨ Nouvelle version de l'appli · Afficher » (`#updateBar`, recharge). Donc une mise en ligne apparaît à
  l'ouverture suivante (ou en touchant « Afficher »). Tout nouveau fichier de l'appli (ou changement du `?v=`
  des icônes) doit être ajouté à `FILES` ; changer `CACHE` purge l'ancienne copie. Testé en vrai (Chrome +
  serveur local) : copie servie, bandeau après publication, nouvelle version à l'ouverture suivante, hors ligne OK.
- `xlsx.full.min.js` — SheetJS 0.20.3 embarqué (pas de CDN), **chargé seulement au moment d'importer**
  (`ensureXLSX`, préchargé à l'ouverture de la carte d'import) : plus de 1 Mo à analyser à chaque ouverture.
- `team.js` — planning d'équipe partagé (module UMD `TeamSync`) : chiffrement WebCrypto
  (PBKDF2-SHA256 600 000 itérations → AES-GCM) avec le code d'équipe, lecture/écriture GitHub.
- `core.test.js`, `team.test.js` — tests : `node --test core.test.js team.test.js` (avant chaque push).
  Pour l'interface : capturer l'appli à 390 px de large (iframe dans une page d'essai, Chrome sans affichage).
- `exemple-planning.xls` — planning fictif pour essayer.

## Règles
- **Consigne de l'utilisateur (17 nov. 2026) : « tout ce qui peut être dynamique, le faire dorénavant »** — bandeaux qui
  défilent, petites animations ; toujours avec repli immobile si « réduire les animations » (`prefers-reduced-motion`) et à
  l'impression. Les bandeaux (`#teamWarn`, `#teamChangesBtn`, vu ou non) défilent en permanence via `marquee`.
  `marquee` ne calcule la vitesse que bandeau visible (ResizeObserver, `buildMarquee`) : construit caché (autre onglet ouvert
  au lancement), il défilait « extrêmement vite » (largeur 0 → texte répété 40 fois en 14 s, signalé le 17 nov. 2026).
- **Confidentialité** : le fichier Excel est lu dans le navigateur et n'est jamais envoyé (texte sous
  l'import `#importHint` adapté selon que l'agent a rejoint l'équipe ou non).
  Ne jamais ajouter d'analytics ni de vrai planning dans ce dépôt (il est public).
  Seule exception, voulue par l'utilisateur : le **planning d'équipe** (noms + codes par jour, rien
  d'autre), chiffré sur le téléphone, publié dans le dépôt public séparé `planning-equipe-COA/donnees`
  (`planning.enc`). Le code d'équipe n'est jamais stocké en ligne (il est donné de vive voix).
- Planning d'équipe : la clé GitHub (fine-grained, **seulement** le dépôt `donnees`, Contents en
  lecture/écriture) est chiffrée avec le code d'équipe dans `donnees/cle.enc` → tout agent qui a le
  code peut publier, la clé ne peut pas toucher à l'appli. Lecture publique via raw.githubusercontent
  (cache ~5 min) ; écriture via l'API contents avec `sha` (conflit → on relit, on refusionne, une fois).
  **Après chaque import** d'un agent de l'équipe, l'appli compare d'elle-même au planning publié et
  affiche un aperçu (« N cases changent » + « Voir les cases qui changent » : `listChanges` / `renderPublishList`,
  par agent, moi d'abord, date · avant → après, ouvert si ≤ 12 cases ou un seul agent, 300 lignes max) : rien ne part sans « Envoyer à l'équipe » (garde-fou
  demandé par l'utilisateur). Envoi = `mergePlan(planning publié, tableau importé)`. Pas de
  proposition si aucune case ne change ; rappel si le mois a été deviné ; « Annuler l'envoi »
  pendant 2 min (republie le planning d'avant). « Versions précédentes » (carte équipe) : historique
  des commits de `planning.enc` (API publique), aperçu des cases différentes du planning d'équipe
  actuel, puis « Restaurer » (republie cette version entière). Messages de commit **sans nom**
  (« Planning publié / restauré ») : l'auteur reste dans le fichier chiffré.
  Synchro à l'ouverture et au retour sur l'appli (60 s min.) si `mh_team_code` ; jamais pendant un
  import. **Jamais appliquer une publication plus ancienne que `plan.teamAt`** : raw.githubusercontent rend
  l'ancienne version ~5 min après un envoi (bug signalé : modifications envoyées « disparues » à la réouverture). `plan.teamAt` = date de la publication reçue (seule info en clair de l'enveloppe), `teamBy`.
  Si le code ne déchiffre plus (code changé) : il est oublié et l'agent doit saisir le nouveau.
  **Données partagées relues même sans nouveau planning** (bug signalé 15 nov. 2026 : numéros utiles « disparus » — quitter
  l'équipe vide `mh_utiles`/`mh_contacts`/`mh_admin` mais gardait `plan.teamAt`, donc après avoir rejoint la synchro voyait
  « même version » et ne relisait rien) : `applyShared` (rôles, numéros, numéros utiles) quand la version est la même mais
  que `mh_shared_at` ≠ version publiée, ou à chaque vérification manuelle ; quitter l'équipe remet `teamAt` à null.
  Lien « Renouveler la clé de publication » masqué (`#teamRenewRow`) sauf si GitHub refuse la clé (`errText` 'cle').
- Ligne d'état de l'onglet Équipe : « Planning d'équipe publié par X le <date de publication> · vérifié … » (formulation
  voulue par l'utilisateur).
- **Alertes d'équipe** (nov. 2026, en haut de l'onglet Planning, `#teamWarn`, `renderTeamAlerts`) — **bandeau d'une seule
  ligne** (demandé : l'ancien bloc prenait trop de place), texte court qui défile s'il dépasse (`renderTicker`, deux copies +
  `translateX(-50%)`, ~22 px/s (45 jugé trop vite), pause au toucher, immobile avec « réduire les animations »). Clé : visible pour le responsable
  dès 14 jours, pour les autres seulement une fois expirée ; toucher (responsable) ouvre directement le formulaire de
  renouvellement (`#teamSetup`) :
  - clé de publication qui expire dans 14 jours ou moins (ou expirée). GitHub n'expose PAS au navigateur
    l'en-tête `github-authentication-token-expiration` (absent d'Access-Control-Expose-Headers) : la date est
    donc saisie à la main (configuration / renouvellement : `#teamTokenExp` ; clé déjà en place : « Indiquer /
    Modifier la date » dans la carte équipe → `T.setKeyExpiry`) et gardée chiffrée dans `cle.enc` (`exp`).
    Copie locale `mh_key` { exp, checkedAt }, relue au plus une fois par jour pendant la synchro.
  - date d'expiration de la clé non indiquée : alerte **seulement sur le téléphone du responsable** (`mh_admin`) ; la toucher
    ouvre la carte Code d'équipe (« Indiquer la date »).
  - planning d'équipe pas vérifié depuis plus de 3 jours (`mh_sync_ok` = dernière lecture réussie chez GitHub,
    même sans nouveauté) ; toucher l'alerte relance la vérification. L'onglet Équipe affiche « vérifié il y a … ».
- Fichiers réels : classeurs **.xlsm** à deux feuilles « MOIS AAAA THEORIQUE » et « MOIS AAAA PLANIFIE »
  (`bestSheet` prend PLANIFIE = planning réel) ; titre « MAI 2027 » en A1, « Tableau de service du
  03/05/2027 au 06/06/2027 », et une ligne « mise à jour » avec une date d'édition : `findContext`
  donne la priorité au mois écrit en lettres et ignore les dates des lignes « mise à jour ».
- **Date « mise à jour » du tableau : RETIRÉE de l'interface** (nov. 2026, choix de l'utilisateur). La case rouge à côté
  de « mise a jour » est une formule =AUJOURDHUI() : ouverte en lecture seule au bureau elle montre le jour du dernier
  enregistrement par le planificateur, mais les fichiers que reçoit l'appli sont toujours des « Copie de… » réenregistrées,
  donc elles portent le jour de la copie (et `wb.Props.ModifiedDate` aussi). Impossible de retrouver la vraie date.
  `findUpdated` reste dans core.js (dates tapées seulement, testé) mais l'appli ne l'affiche plus.
  **Remplacée par une saisie facultative** (demandée, non bloquante) : après chaque import, champ `#updDate` « Date de mise
  à jour du tableau » (encadré bleu bien visible juste sous la zone d'import, au-dessus de « Planning enregistré » ; pas
  « case rouge » : c'est la date qui est en rouge) → `plan.updated` / `plan.changesUpdated` (AAAAMMJJ), publiée avec le planning
  d'équipe (`updated`, `typedUpdated()` au moment de l'envoi ; vide = null) et reçue par les collègues. Affichée : carte
  « Dernier planning modifié le … » (sinon « Le dernier planning a changé ») et en tête du panneau des modifications.
  **Date de mise en ligne** (demandée) : « Mis en ligne le 3 novembre à 21:40 par GUILLEN » (`onlineText`, = `plan.teamAt` /
  `teamBy`, date de la publication d'équipe reçue ou envoyée) sous la carte et en tête du panneau des modifications.
  Si aucune case ne change mais que la date tapée est nouvelle, l'aperçu propose « Envoyer la date à l'équipe » (signalé :
  sinon rien n'était proposé) ; changer la date relance la comparaison (`schedulePublish`).
- Mois : `monthFromText` lit aussi les abréviations suivies d'une année (« DEC 2026 », « NOV 2026 ») ;
  `findContext` remonte jusqu'au titre de la feuille pour le 2e bloc d'agents (sinon rangé au mauvais mois).
  Classeurs à 3 feuilles (« THEORIQUE », « PLANIFIE New TS ROA », « QUATRE Mi Temps ») : `bestSheet`
  garde la plus complète (« QUATRE Mi Temps », confirmé par l'utilisateur). Noms avec suffixes de contrat
  **gardés tels quels** (ils portent le contrat, `contractOf`) : « 1/2 T » = mi-temps, 3 jours travaillés
  par semaine au plus (permutation écartée au-delà) ; « 32 » = 32 h par semaine, **aussi temps partiel : 3 jours par semaine
  au plus** (infos de l'utilisateur, 17 nov. 2026 ; avant : seulement classé après) ; « 80% » ignoré. Plein temps : 6 jours
  par semaine (lun.→dim.) au plus (`maxWeekDays`, écarté au-delà). **Soir suivi d'un matin interdit** (`soirMatin`, écarté).
  9 h minimum entre deux vacations (inchangé).
- Format réel : deux blocs d'agents, en-têtes « lu ma … di » puis numéros de jour (05 … 31, 01),
  mois dans un titre « OCTOBRE 2026 » ou le nom de la feuille, colonnes code/remarque à droite.
  Les homonymes dans deux blocs aux mêmes dates deviennent « NOM (2) ».
- Codes : M Matin 6h-14h, S Soir 14h-22h, N Nuit 22h-6h (finit le lendemain), J Journée 7h30-16h30,
  JS Journée de solidarité (libellé « JS », toujours sans horaires), FORM Formation (pastille
  « Form » violette, jour travaillé ; absent du vrai planning, présent dans l'exemple),
  R Repos, Tn Tombée de nuit, RF, RC, RCN, ATT Repos, RECUP Récupération, ABJ Absence justifiée (Autres,
  CODES_VERSION 9), TTV Télétravail (jour travaillé, 7 h, comme JS), DEL Délégation (Autres), F Férié (repos, blanc)
  (CODES_VERSION 10, nov. 2026),
  RECU « Recup » (pastille « Recup » via `abbr`, blanc ; « RECU » se lisait « reçu »), CA/C Congé, EM Enfant malade,
  X affiché « X » tel quel (choix de l'utilisateur : ne pas afficher de motif), rangé dans « Autres ».
- **Tous les codes** vont dans l'agenda, en **journée entière sans horaires** (tout le monde
  connaît les horaires). L'option « Ajouter les horaires » a été retirée à la demande de
  l'utilisateur : l'interface n'expose plus ni horaires ni réglage début/fin. Les horaires restent
  dans `DEFAULT_CODES` (core.js, option `withHours` de `buildEvents`) mais l'appli ne s'en sert pas.
- Couleurs (`color` de chaque code, `COLORS` dans core.js) : marron Matin, jaune Soir, bleu Nuit,
  blanc pour tous les repos, vert pour les congés (CA, C). Couleurs au choix : marron, jaune, bleu, blanc, vert, orange, rouge, violet,
  rose (ajoutée le 17 nov. 2026, demandée ; pas de rond rose dans les emoji → 🩷 dans l'agenda du téléphone), turquoise (ajoutée le 7 déc. 2026, demandée ; 🩵 dans l'agenda, pastille #12a4a4). Apple et Google ignorent la couleur d'un
  événement importé : elle est donc rendue par une pastille emoji en tête du titre (« 🟤 Matin »),
  plus la propriété COLOR. Réglable par code dans « Codes et couleurs ».
  Pastilles sans couleur (J, JS, EM, X, ABJ…) : gris `--chip` éclairci en mode sombre (#4a5a6f) pour rester lisibles.
- Si un changement des valeurs par défaut doit toucher les réglages déjà enregistrés sur les
  téléphones, incrémenter `CODES_VERSION` dans app.js et ajouter la migration dans `loadCodes`.
- Case « Seulement à partir d'aujourd'hui » (cochée par défaut, `mh_from_today`) : n'exporte pas les jours passés.
- Calendrier : `mh_plan` = { agents: { NOM: { AAAAMMJJ: CODE } }, at, file, changes, changesSeen }.
  Toute l'équipe est gardée (pour « Aussi Matin : … » au toucher d'un jour), 400 jours max.
  `mergePlan` : un nouveau tableau remplace **les jours qu'il couvre** (pas toute la plage du 1er au dernier jour :
  bug du 28 déc. 2026, janvier + mars → août importés d'un coup effaçaient février, absent des fichiers ; `diffSnapshot`
  reçoit aussi ces jours couverts pour ne pas signaler le mois absent comme modifié), le reste est conservé.
  Recalculé depuis `state.planBefore` à chaque réglage du fichier (feuille, mois, codes).
  Import de **plusieurs fichiers d'un coup** (`readFiles`, `<input multiple>`, glisser-déposer) :
  meilleure feuille de chaque fichier, triés par date, combinés par `combineResults` (même nom =
  même agent, le plus récent l'emporte sur un jour commun). Pas de choix de feuille ni de mois en
  multi : avertissement `#multiWarn` si un mois a été deviné (importer ce fichier seul pour régler).
  Compte rendu par fichier (`renderImportReport`, `#importReport`) : période lue, nb d'agents, mois
  deviné, nom de l'utilisateur trouvé / écrit autrement / absent, fichiers non reconnus.
  Tous les codes s'affichent dans le calendrier, même décochés (la case ne vaut que pour l'export).
  À l'ouverture : mois en cours s'il a des jours, sinon le prochain mois rempli.
  Sans planning sur le téléphone, le calendrier s'affiche quand même, vide (`EMPTY_PLAN` via
  `planView()`) : grille, liste, notes et résumé à zéro ; menu des agents masqué.
  Résumé du mois sous le calendrier (`monthSummary`, `dayKind`) : jours travaillés = codes à
  horaires (M, S, N, J) + JS + FORM ; repos = pastille blanche (R, Tn, RF, RC, RCN, RECUP, RECU, ATT) ;
  congés = pastille verte (CA, C) ; autres = le reste (EM, X, codes inconnus).
  Résumé « Ce mois / Année » (`mh_sum`) + ligne « Travaillés en majoration » : dimanches, fériés
  (`frenchHolidays`, Pâques calculée) et nuits travaillés, comptés le jour où le service commence.
  En haut : « Aujourd'hui / Demain » pour `mh_name` (toucher = aller au jour). Rappel à partir du 20
  si le mois suivant manque. Détail d'un jour (grille ou liste dépliée) : férié, équipe du jour
  groupée par code (`teamOfDay`), « 🔁 Permutations possibles » si l'agent travaille ce jour (pas pour les
  jours passés) : `swapOptions` → une liste classée de la meilleure à la moins intéressante (`score`) :
  même jour (collègue sur un autre horaire) ou deux jours (collègue en repos prend mon service, je prends
  le sien un jour où il travaille et où je suis en repos, ±31 j, jamais avant aujourd'hui, 3 dates max par
  collègue). Règles de l'utilisateur : **9 h de repos minimum** (en dessous : écarté) mais « si on peut
  éviter » → repos < 11 h classé après, avec « ⚠️ repos de … seulement » ; 6 jours travaillés d'affilée
  au plus (« Série ATTENTION (6) » sur le vrai tableau : 6 classé après), 3 nuits d'affilée au plus,
  semaine (lun.→dim.) > 48 h classée après (JS/FORM sans horaires = 8 h–17 h). Ensuite : même jour,
  jour rendu proche, même horaire. Règles vérifiées sur 6 vrais mois (oct. 2026 → mai 2027) : repos
  mini 9 h 30 (S→J), 6 jours max, 3 nuits max, après N toujours N ou TN, semaine max 52 h (10 > 48 h).
  Carte « 📏 Règles du planning » retirée à la demande de l'utilisateur (vue par tous) ; `planStats`
  reste dans core.js (testé) pour une analyse ponctuelle.
  6 affichées + « Voir les N autres » ; pour les deux agents ; puis collègues en repos sans jour à rendre, et
  note perso (`mh_notes` = { AAAAMMJJ: texte }, jamais envoyée, même avec le planning d'équipe).
  **Onglets en bas** (nov. 2026) : « Planning » (Aujourd'hui/Demain, calendrier Mois ou Liste `mh_view`,
  détail du jour, résumé), « Équipe » (`renderTeamTable` : agents en lignes, jours en colonnes, noms figés,
  ordre personnalisable, sinon « moi » en premier puis alphabétique ; détail du jour avec toute l'équipe) et
  « Réglages » (Je suis, import, export agenda, partage, code d'équipe, mes notes, codes et couleurs).
  Visibilité 100 % CSS : `body[data-tab]` + attribut `data-tab` des cartes (`data-tab="planning equipe"` pour le
  calendrier) + classes `only-planning` / `only-equipe` dans la carte calendrier. `setTab()`, `goTo('import'|'export')`
  (rappel de fin de mois, accueil, calendrier vide, bandeau des changements). `mh_tab` mémorise Planning ou
  Équipe (jamais Réglages). Pastille `#settingsDot` sur Réglages tant qu'un « Envoyer à l'équipe » attend.
  Barre masquée pendant une saisie (`body:has(…:focus)`). Glisser à gauche/droite change de mois (Mois, Liste).
  Haut du calendrier : titre, « Aujourd'hui » (seulement si on regarde un autre mois/jour), ‹ › ; puis une ligne
  [planning affiché (« · moi »)] [⇄ Comparer…]. « Comparer » (Planning ; non mémorisé) : 2e pastille sous la
  mienne, cadre vert pointillé = l'un travaille pendant que l'autre est en repos (échange possible).
  Vue Équipe : « Surligner : » + pastilles des codes du mois (`state.cal.hl`) → les autres cases s'estompent et
  une ligne « Total » compte ce code par jour.
  Détail du jour compact (onglet Planning, grille ou liste) : « Avec toi : … » (même service), « 👥 Toute l'équipe
  ce jour-là (N) » replié, permutations repliées, « 📝 Ajouter une note » (le champ n'apparaît qu'au toucher ou
  s'il y a déjà une note). Onglet Équipe : toute l'équipe dépliée, pas de note.
  Le détail du jour (vue Mois, vue Équipe, cartes Aujourd'hui/Demain) s'ouvre dans un **panneau depuis le bas**
  (`#daySheet`, `openDay` / `closeDay`, `state.dayOpen`) : fond, ✕, Échap ou glisser vers le bas pour fermer ;
  fermé au changement de mois ou d'onglet. La vue Liste garde son détail déplié dans la liste.
  Vue Équipe, lignes : seulement les agents qui ont un code dans le mois (sauf moi). Un même nom écrit autrement
  d'un tableau à l'autre (« BLANCKAERT » / « BLANCKAERT 1/2 T (2) » ; le tableau d'octobre finit le 1er novembre)
  est fusionné en une ligne s'ils n'ont aucun jour en commun dans le mois (vrais homonymes, ex. ANDRIEU 32 /
  ANDRIEU 1/2 T, gardés séparés car ils se chevauchent). Fusion d'affichage seulement : le planning garde les deux noms.
  Vue Équipe : **une seule barre de défilement vertical (la page)**. Le corps du tableau (`.tt-wrap`) ne défile
  qu'horizontalement ; l'en-tête des dates est un tableau à part (`.tt-head`, `position: sticky` en haut de l'écran),
  colonnes identiques (`<colgroup>` 8,6 em + 2,3 em par jour, `table-layout: fixed`), défilement horizontal
  synchronisé dans les deux sens. (Avant : cadre à défilement vertical propre → deux « ascenseurs », signalé.)
  **Jours travaillés encadrés** (19 nov. 2026, demandé) : vue Mois = petit tiret de couleur en bas de la case + cadre fin (1,5 px, « plus design », demandé) seulement sur aujourd'hui (22 nov. 2026, demandé : le jour actuel se perdait quand tous les jours travaillés étaient encadrés), vue Liste = trait à gauche, aujourd'hui toujours encadré, cadre (`.today-box`, 1,5 px, couleur du service ou accent un jour de repos, bord gauche 5 px s'il est travaillé) qui englobe aussi le détail déplié du jour (25 nov. 2026, demandé), couleur du
  service (`workAttr` → `data-work` + `--wc` d'après `COLORS`, accent pour J/JS/TTV sans couleur) ; pas en mode « Comparer ».
  Option « Cases colorées » (Réglages → carte « Affichage du calendrier », séparée de « Codes et couleurs » à la demande de l'utilisateur, `mh_cal_style` = 'tint', classe `body.tint-cells`) :
  case du jour teintée par service, repos sans couleur ; « Pastilles » reste l'affichage par défaut (choix de l'utilisateur :
  plus parlant en mode clair, proposé au choix de chacun).
  Permutations : bouton « ✉️ Proposer » (seulement sur mon propre planning) → message déjà rédigé
  (`swapMessage`) : SMS au numéro partagé (`sms:NUM?&body=`, iPhone et Android), sinon feuille de partage,
  sinon copie.
  Heures théoriques (`codeMinutes`, `monthHours`) : durée des horaires du code (sans pause, nuit à
  cheval), `hours` pour JS et Formation (7 h) ; total du mois + semaines ISO, total de l'année.
  Commentaires de cases Excel (`cell.c` → `matrix.notes` → `entry.note`) gardés dans
  `plan.remarks` { NOM: { AAAAMMJJ: texte } } (fusionnés comme les codes, publiés avec le planning
  d'équipe), signalés partout : message après import (« 💬 N commentaires lus »), 💬 sur la case
  (Mois, Équipe), texte sous la ligne (Liste) et dans « Aujourd'hui / Demain », détail du jour. Onglet Équipe : le détail du jour
  liste les commentaires de **tous** les agents ce jour-là (`.day-remarks` ; signalé : les bulles ne montraient rien au toucher).
  Accueil au premier lancement (`mh_welcome`, `mh_name_ok`) : récupérer le planning (champ code
  d'équipe + « 📋 Coller » + « Rejoindre », ou import), puis choisir son nom ; jamais montré à qui
  avait déjà planning + nom.
  iPhone : l'icône d'écran d'accueil a un stockage séparé de Safari (code, planning, notes perdus à
  l'ajout — impossible à contourner). Dans Safari (`isIOS && !isStandalone`), la carte équipe propose
  « 📋 Copier le code pour l'écran d'accueil » ; l'accueil de l'icône le recolle en un geste.
- **Modifications du dernier planning** (nov. 2026, demandé : « pas d'endroit qui dise clairement les modifications ») :
  lien `#teamChangesBtn` sous le haut du calendrier (onglets Planning et Équipe) → panneau `#changesSheet`
  (`openChanges`, `changeGroupsHTML` partagé avec l'aperçu d'envoi) : toute l'équipe, moi d'abord, date · ancien → nouveau,
  jours passés en gris, « Planning importé / reçu de l'équipe le … comparé au précédent ». Reste visible après « J'ai vu »,
  jusqu'au planning suivant qui change quelque chose (`applyAgents` garde `changes` si le nouveau ne change rien,
  ex. recevoir la version qu'on vient d'envoyer ; `changesAt`, `changesFrom`). Le bandeau 🔔 a « Voir toutes les modifications »
  (bouton plein). **Depuis le 15 nov. 2026 (demandé : moins de place, éviter de faire défiler)** : `#teamChangesBtn` est une
  **ligne unique** — non vu : orange, texte qui défile (`marquee`, partagé avec `renderTicker`) « Nouveau planning modifié le … ·
  N changements pour toi / rien ne change pour toi · N cases au total · Mis en ligne le … par … » + pastille « Voir › » ; vu :
  grise, immobile, coupée « … ». Le grand bandeau `#calChanges` n'est plus affiché ; « J'ai vu » est en bas du panneau des
  modifications (`#changesSeenBtn`). Le numéro du jour actuel pulse doucement (`today-pulse`, Mois et Liste ; coupé avec
  « réduire les animations » et à l'impression). Compte à rebours de prise de service proposé puis écarté (« stressant »).
- Jours modifiés : à chaque import, `diffSnapshot` compare chaque agent à son planning précédent ;
  bandeau « 🔔 » + point orange sur les cases jusqu'à « J'ai vu » (`changesSeen`), repris dans
  l'export. L'ancien suivi par export (`mh_snap`) n'est plus écrit ; il sert une fois de point de
  départ à `mh_plan`.
- Export : case « Rappel la veille à 20 h » (`mh_alarm`, cochée par défaut) → VALARM sur les jours
  travaillés. Apple le garde à l'import ; Google Agenda ignore les alarmes importées.
  **Notifications web** (nov. 2026, demandées) : relais Cloudflare Worker gratuit (`notif/worker.js`, collé par l'utilisateur
  dans le tableau de bord, KV lié sous `SUBS`, aucun secret : clés VAPID créées au 1er appel et gardées dans KV). Accès =
  SHA-256 de « planning-coa-notif| » + code d'équipe (`notifKey`), 1re clé reçue retenue (entrée KV `cle` ; code d'équipe
  changé → supprimer `cle` dans KV). Routes : GET /vapid, POST /subscribe, /unsubscribe, /notify (message chiffré aes128gcm,
  abonnés 404/410 supprimés, `except` = l'envoyeur). Appli : `NOTIF_URL` = https://planning-coa-notif.k8ggjsddnp.workers.dev (branché le 15 nov. 2026 ; vide = carte cachée), carte Réglages
  « Notifications » (`#notifCard`, après Code d'équipe ; iPhone : seulement depuis l'icône d'écran d'accueil, iOS 16.4+),
  `mh_push` (date du dernier abonnement, redonné au relais chaque semaine), `notifyTeam` après envoi, annulation,
  restauration — message **sans nom**. sw.js : `push` → notification, clic → `./?notif=1` (ou message `check-team`) →
  `syncFresh` : lecture par l'API publique GitHub (`readFresh`, sans le cache de 5 min de raw.githubusercontent).
  Testé : relais sous Node (déchiffrement http_ece, signature JWT), appli avec abonnement simulé, puis **en vrai sur l'iPhone
  de l'utilisateur le 15 nov. 2026** (route POST /test = essai vers ce seul téléphone, bouton « Tester sur ce téléphone »).
  Titre des notifications « Planning d'équipe » (l'iPhone ajoute déjà « from Planning COA »). Le code du relais se recolle à
  la main (Cloudflare → planning-coa-notif → Modifier le code → Cmd+A/Cmd+V → Déployer) ; le collage ne marche pas sur iPhone.
- **Refonte légère** (22 nov. 2026, validée sur captures avant/après) : « Aujourd'hui » en grande carte teintée de la couleur du
  service (`.nd-today`, `--wc`), « Demain » en ligne dessous (`.nd-next`) ; carte du calendrier sans fond (`.card.cal` transparent,
  cases blanches ; Liste, tableau Équipe et résumé gardent leur carte) ; en-tête compact (titre 1,3 rem, boutons 40 px) ;
  **Réglages en sections façon iPhone** (`.sgroup-title` + `.sgroup` : Moi / Mon planning [import, agenda, sauvegarde des notes] /
  Équipe [partager, code d'équipe, notifications] / Apparence [affichage, codes et couleurs] / Aide), icônes dans un carré de
  couleur par section ; une section sans carte visible est masquée (`:has`). L'ordre ci-dessous est l'ancien.
- **Passe design + « appli vivante »** (22 nov. 2026, validée par l'utilisateur, captures avant/après) :
  **un seul bandeau** en haut du Planning (`#teamWarn`, `renderBanner` = `alertLines` + `remindLine`) : une phrase courte et
  fixe à la fois (`text`, texte complet dans `long` → aria-label), plusieurs phrases se relaient toutes les 4,5 s (glissement,
  points), toucher = action de la phrase affichée (`act` : key / sync / staff / import). `#calRemind` reste caché (son texte
  passe dans le bandeau). Remplace le texte qui défilait en continu. « Importer » de l'en-tête = bouton rond (bleu pulsant si
  le planning suivant est attendu). **Aujourd'hui vivant** (`liveHTML`, rafraîchi toutes les 30 s) : compte à rebours avant la
  vacation, barre d'avancement + temps restant pendant (nuit d'hier encore en cours le matin comprise), « Reprise dans N jours »
  un jour de repos/congé. Accueil : se replie tout seul quand planning + nom sont faits. Équipe : jours à effectif à vérifier =
  petit point rouge (plus de colonne rouge), « Surligner » sur une ligne qui défile. Pastilles Tn (bleu clair) et RF (gris)
  distinctes de R (seulement couleur « blanc »), `chip()` porte `data-code`. Congés : même calendrier que Planning. Mois qui
  glisse au changement, entrée douce des cartes, léger enfoncement au toucher ; tout est immobile si « réduire les animations ».
  Ajouts du même soir (demandés) : **mot d'accueil** au-dessus d'Aujourd'hui (`helloHTML` : Bonjour / Bon après-midi / Bonsoir /
  Bonne nuit, « Bonne nuit de travail » pendant une nuit, prénom = mots en minuscules du nom), **« Prochains congés dans N jours »**
  (`nextLeaveHTML` : planning + jours posés dans Congés, 120 jours), **tirer vers le bas** en haut de Planning / Équipe = vérifier
  le planning d'équipe (`#ptr`, seulement si l'agent a rejoint l'équipe, cercle qui se remplit puis tourne pendant `syncTeam`) ; **testé en vrai sur l'iPhone de Raph le 22 nov. 2026 : OK**).
- **Refonte étape 1** (déc. 2026, avis design accepté par Raph) : sous le titre du mois, une seule ligne = pastille
  **« Moi ▾ »** (`#agentBtn`, nom du collègue + point orange quand on regarde un autre planning), pastille **« Comparer »**
  (`#cmpBtn`, verte avec le nom pendant une comparaison, toucher = arrêter) et **Mois / Liste en icônes** (`.seg-mini`).
  Les deux `<select>` (`#calAgent`, `#calCompare`) restent cachés (`.pick-native`) et gardent la logique (valeur + `change`) ;
  le choix se fait dans `#pickSheet` (`openPick('agent'|'compare')`, initiales, explication de Comparer = `INFO.compare`, plus
  de « i » à l'écran). Calendrier « Pastilles » : plus de cases encadrées (fond transparent), aujourd'hui = fond teinté +
  rond plein de la couleur du service, jour choisi = fond léger ; **le tiret des jours travaillés reste** (demandé le 19 nov.).
  « Cases colorées » inchangé. Étapes suivantes prévues : 2 = gestes, transitions, barre d'onglets flottante ; 3 = Équipe,
  Congés, Réglages harmonisés, moins de « i », textes plus courts.
- **Refonte étape 2** (déc. 2026) : **barre d'onglets flottante** (`.tabbar` détachée des bords, arrondie, translucide
  `backdrop-filter`), **capsule qui glisse** sous l'onglet actif (`.tab-ind`, position = variable CSS `--ti` posée dans
  `setTab` et à l'init) ; `main` a un padding bas de 112 px, `.update-bar` remontée au-dessus. **Fondu à chaque changement
  d'onglet** (`main.tab-in`, animation `tabIn`). **Glissement des mois qui suit le doigt** sur `#calGrid`/`#calList`
  (translation `dx*0.45` + opacité, mois changé si |dx| > 50 et geste horizontal, retour animé sinon). Tout est coupé
  en `prefers-reduced-motion` (`reduceMotion()`), barre normale à l'impression.
- **Refonte étape 3** (déc. 2026, « tu peux aller au bout ») : moins de « i », textes raccourcis, mêmes lignes partout.
  Équipe : plus de « i » sur Surligner ni Réorganiser ; consigne courte à gauche + pastille discrète **« ↕ Ordre des noms »**
  (`#ttReorder.tt-reorder`, l'écran de réorganisation garde son explication). Congés : plus de « i » CA/RC (dit dans
  l'astuce : « Les RC ne sont pas décomptés des 26 »), légende en étiquettes `.lgi` insécables, « Où poser pour plus de
  repos » et « Poser une période » = lignes icône + chevron (`.leave-range > summary`), « Envoyer ma demande » grisé
  franchement + raison dessous (`#leaveShareHint`, quand toutes les périodes sont déjà au planning). Réglages : textes
  « Je suis » / import raccourcis, zone d'import plus compacte, « Date de mise à jour » en simple encadré gris (plus
  d'aspect alerte bleue), « Ajouter à mon agenda » sans badge facultatif, options agenda sans « i ». Les « i » restants :
  Permutations, résumé du mois (majoration, heures), Affichage ; `INFO.hl/reorder/leaveMode/fromToday/alarm` ne sont plus
  utilisés à l'écran (gardés dans `INFO`).
- **Vue Semaine dans Équipe** (déc. 2026, accord de Raph : « la vue mensuelle est pas mal aussi » → Mois reste par
  défaut) : bascule `.tt-view` Mois / Semaine en haut de `#calTeam` (choix gardé dans `localStorage['mh_team_view']`).
  En Semaine (`renderTeamWeek`) : pastilles des semaines du mois affiché (`.wk-pick`, `data-wk` = 1er jour, mémorisé dans
  `state.cal.wkKey` ; sinon semaine du jour choisi ou d'aujourd'hui), puis un bloc par jour (`.wk-day`, `data-key` → même
  détail du jour qu'un toucher dans le tableau) : vacations travaillées et congés via `C.teamOfDay` (kind travail/conge,
  repos masqués), moi en gras bleu, férié, effectif en version courte (« M −2 », phrase complète dans le détail).
  Les flèches ‹ › changent toujours de mois.
- **Petits « i » d'explication** (22 nov. 2026, demandé : « on m'a déjà demandé ce que c'était [Comparer] ») : `infoBtn(clé)` /
  `<button class="info-btn" data-info="…">i</button>`, textes dans `INFO` (app.js), bulle unique `#infoPop` sous le bouton (au-dessus
  s'il n'y a pas la place), fermée au toucher ailleurs, au défilement, à Échap et au changement d'onglet. Placés : Comparer,
  Surligner, Réorganiser les noms, Permutations possibles, Travaillés en majoration, heures théoriques, Je pose CA/RC, options
  d'export (à partir d'aujourd'hui, rappel la veille). À compléter pour toute nouvelle option pas évidente.
- Onglet Réglages, dans l'ordre : « 👤 Je suis », import, export, « 📲 Partager l'application », « 🔑 Code d'équipe »
  (ordre voulu), « 📝 Mes notes », « 🎨 Codes et couleurs ». Cartes dépliantes `<details class="fold">` avec une
  flèche à droite (`summary::after`, marqueur natif masqué). Import ouvert tant qu'il n'y a aucun planning et dès
  qu'un fichier est lu (aperçu + « Envoyer à l'équipe » y sont) ; replié à l'ouverture sinon ; après l'import,
  « 📅 Voir le planning » (et retour automatique sur Planning si l'accueil attend « Qui es-tu ? »). Titre de
  l'import : « Importer un nouveau planning » (verbe voulu : « Nouveau planning » seul faisait croire qu'un
  planning attendait là).
- **Export agenda** (`renderPreview`, appelé par `renderCalendar`) : toujours disponible dès qu'un planning est
  sur le téléphone (importé OU reçu de l'équipe), pour `mh_name` (sinon le planning affiché). Avant nov. 2026 il
  n'existait qu'après un import dans la même session et pouvait prendre le premier agent de la liste.
- **Mes notes** : sauvegarde dans un fichier JSON (`{ app: 'planning-coa', type: 'notes', v: 1, notes }`, feuille
  de partage sur téléphone, sinon téléchargement) et restauration (fusion : les jours sans note sont remplis, une
  note différente déjà présente est gardée). `navigator.storage.persist()` demandé à la 1re note (pas au
  lancement : Firefox afficherait une question).
- **Ordre des noms (vue Équipe)** : bouton « ↕︎ Réorganiser les noms » → liste avec poignée ☰ à gauche
  (glisser-déposer au doigt, Pointer Events, défilement auto près des bords), « Terminé »
  (enregistre), « Par défaut » (toi en premier puis alphabétique), « Annuler ». `teamOrder`,
  `renderReorder`, `saveOrder`. **Ne jamais écrire de vrais noms dans ce code public** : l'ordre vit
  dans `mh_roles.order` (noms complets) et part chiffré avec le planning d'équipe (`roles`, le plus
  récent l'emporte ; commit « Ordre mis à jour »). Nouveaux agents ajoutés à la fin (alphabétique).
  **À l'affichage, l'utilisateur du téléphone (`mh_name`) passe toujours en tête**, l'ordre partagé ensuite (signalé le 18 nov.
  2026 : celui qui avait réglé l'ordre apparaissait premier chez tout le monde) ; « Réorganiser » montre et enregistre l'ordre
  partagé brut (`teamOrder(names, me, true)`).
  **Lignes masquées** (18 nov. 2026, demandé : supprimer deux lignes en double / obsolètes) : bouton « Masquer » sur chaque nom
  de « Réorganiser les noms », **responsable seulement** (`mh_admin`), section « Lignes masquées … Réafficher » ; `roles.hidden`
  { nom du tableau: 1 }, envoyé chiffré avec `roles` (jamais de vrais noms dans le code). `planView()` les retire de tout
  l'affichage (vue Équipe, menus, effectif, permutations, congés, impression ; jamais `mh_name`) ; `state.plan` les garde.
  **Noms affichés** : sans surnom, la mention de contrat quitte le nom et devient un badge (`C.splitName` :
  « NOEL 1/2 T (1) » → NOEL ½, « TESSIER 32 80% » → TESSIER 32h ; `nameTable`, `shown`, `nameHTML`, `tagsHTML`,
  `nameText` pour les menus) ; si deux agents ont alors le même nom (ex. « ANDRIEU 32 » / « ANDRIEU 1/2 T (1) »),
  leurs noms complets sont gardés. Le contrat des règles (`contractOf`) lit toujours le nom complet.
  Surnom : ✏️ dans « Réorganiser les noms » (`aliasDraft`, champ prérempli avec le surnom ou le nom complet) →
  `mh_roles.alias` { nom du tableau: nom affiché }, envoyé chiffré avec `roles` ; les clés du planning restent les
  noms du tableau (« NOM (2) ») ; vide, nom d'origine ou nom court automatique = retiré. Demandé pour distinguer
  deux homonymes. `loadRoles` est mis en mémoire (`rolesCache`, mis à jour par `saveRoles`).
  **Groupes de permutation** (15 nov. 2026, demandé : « les ROA peuvent changer entre eux et les COA entre COA » ; deux agents
  « en journée » à part) : pastille COA / ROA / Journée sur chaque nom de « Réorganiser les noms », modifiable **seulement
  sur le téléphone du responsable** (`mh_admin`), lecture seule ailleurs (champ « code responsable » + « Déverrouiller » en tête
  de la liste, `#roUnlock`, vérifié contre l'empreinte `utiles.admin` : l'icône iPhone n'avait pas `mh_admin`, signalé) ; `roles.group` { nom du tableau: 'roa' | 'jour' },
  absent = COA, envoyé chiffré avec `roles` (jamais de vrais noms dans le code). `agentGroup` : nom exact, sinon nom de même
  base disparu du planning (renommé), sinon COA. `swapOptions(..., { canSwap })` (core.js, testé) ne propose que le même
  groupe (« Entre ROA seulement » sous les permutations).
  **Effectif dépassé** (17 nov. 2026, demandé) : `C.staffAlerts(plan, groupOf, keys)` (core.js, testé), limites `STAFF_LIMITS`
  COA 3 matins / 2 soirs / 1 nuit (2 soirs confirmé), ROA 1 / 1 / 1, groupe « jour » ignoré ; « trop » et aussi « manque »
  (demandé le 17 nov., option `missing`) — manque seulement si le jour est couvert par le planning (≥ 60 % des agents du mois
  y ont un code) et si le groupe y est présent. Libellé « Effectif à vérifier » ; bandeau : une entrée par jour, « +1 matin COA,
  −1 nuit COA ». Affichée : ligne du bandeau `#teamWarn` (31 prochains jours, toucher → onglet Équipe + détail du 1er jour),
  colonne de date soulignée en rouge dans la vue Équipe (`th.staff`, détail au survol), encadré rouge dans le détail du jour
  (`.day-staff`). Dépend des groupes réglés par le responsable (sinon les ROA comptent comme COA).
  Menus de noms toujours alphabétiques (sur le nom affiché). Retirés à la demande de l'utilisateur : carte « Rôles des
  agents » (ROA/COA) puis « toucher un nom = fin de liste » (`mh_roles.np` encore lu par défaut).
- **Numéros de téléphone (volontaires)** : carte équipe → « 📞 Mon numéro » (pour `mh_name`), Partager /
  Retirer. Stockés dans le planning d'équipe chiffré (`contacts` { NOM: { tel, at } }, commit
  « Coordonnées mises à jour »), copie locale `mh_contacts` (vidée en quittant l'équipe). **Toute
  publication doit reporter `contacts` du planning actuel** (envoi, annuler, restaurer, ordre), sinon
  les numéros sont perdus. Affichés en liens tel:/sms: dans « Équipe du jour » et « Pour un échange »
  (`nameWithPhone`). Limites dites à l'utilisateur : visibles par tous ceux qui ont le code, restent
  dans l'historique chiffré. Rotation automatique du code écartée (sans intérêt) : changer le code
  quand quelqu'un quitte l'équipe.
- **Statistiques et liste des membres : RETIRÉES** (nov. 2026, à la demande de l'utilisateur, le soir même de leur mise
  en ligne). Plus aucun comptage (ouvertures, vues, présence), plus de liste des inscrits ; les clés locales `mh_members`,
  `mh_usage*`, `mh_stats*` sont effacées au lancement, et `members` / `usage` / `pubs` ne sont plus reportés par
  `keepShared` (ils disparaissent du planning chiffré à la publication suivante). Ne pas les remettre sans demande.
  Restent : `pub` { at, by } = dernier envoi de PLANNING (les commits de numéros, d'ordre… changent `at`/`by` de
  l'enveloppe), affiché via `pubAtOf` / `pubByOf` ; « Versions précédentes » masque les commits sans planning (`OTHER_COMMITS`).
  Analytics extérieures (GoatCounter) écartées.
- **Numéros utiles (opérationnels uniquement)** : icône 📞 en haut à droite (`#utilesBtn`, visible une fois
  l'équipe rejointe) → panneau depuis le bas (`#utilesSheet`) : service + numéro, Appeler / SMS.
  Cadenas visible **seulement sur le téléphone du responsable** (`mh_admin` = '1' après une saisie
  réussie du code) ; ailleurs, appui long de 2 s sur l'icône 📞 (ou sur le titre du panneau) l'ouvre avec
  le cadenas (pas de sélection de texte iPhone : `-webkit-touch-callout: none`).
  **Seul le responsable modifie** : « 🔒 Modifier (responsable) » demande le code responsable (≥ 3 mots,
  différent du code d'équipe), défini la 1re fois ; seule son empreinte PBKDF2 est gardée
  (`TeamSync.hashSecret/checkSecret`, champ `admin`). Verrou applicatif (pas cryptographique), dit à
  l'utilisateur. **Plusieurs numéros par service** (demandé) : `{ label, tels:[{tel, note}], tel }` (`tel` = 1er numéro, lu par
  les anciennes versions ; `telsOf` relit l'ancien format), « + Autre numéro », précision facultative ; liste toujours **triée par
  ordre alphabétique** des services (`byLabel`, affichage et enregistrement). Liste dans le planning chiffré (`utiles` { list, at }, commit « Numéros
  utiles mis à jour »), copie locale `mh_utiles`. **Toute publication doit reporter `utiles` et
  `admin`** via `keepShared(current)`. Pas de numéros de collègues dans ce panneau (choix de l'utilisateur).
- **Imprimer / PDF** (nov. 2026) : bouton imprimante en haut à droite, à côté de 📞 (`#calPrint`, onglets Planning et
  Équipe, dès qu'un planning est sur le téléphone ; pas dans l'en-tête du calendrier : le mois y était tronqué à 360 px) → panneau `#printSheet` : Quoi = « Mon planning » (**seulement `mh_name`**, demandé par l'utilisateur ;
  désactivé sans « Je suis »), « Le planning de l'équipe » ou « Les deux » (défaut selon l'onglet) ; Période = mois
  affiché ou « Du … au … » (3 mois max). `doPrint` fabrique les pages dans `#printArea` (enfant direct de `body`) puis
  `window.print()` ; `body.printing` + `@media print` n'impriment que cette zone ; `afterprint` la vide. Une page par
  mois : mon planning en A4 portrait (grille lun→dim, code + libellé, férié, commentaires, résumé, légende), l'équipe
  en A4 paysage (`@page team`, lignes = `teamRowsFor`, partagé avec la vue Équipe). Mois sans aucun code : pas de page.
  PDF = fenêtre d'impression du téléphone (Android « Enregistrer au format PDF », iPhone Partager → Fichiers).
  Couleurs forcées (`print-color-adjust: exact`), thème clair imposé dans `#printArea`.
- **Onglet « Congés »** (17 nov. 2026, demandé ; 4e onglet entre Équipe et Réglages, `#leaveCard` `data-tab="conges"`,
  `renderLeave`, mémorisé dans `mh_tab`) : pose de vacances **seulement sur le téléphone** (`mh_leave` = { days: { AAAAMMJJ: 1 } },
  jamais envoyé : « tout le monde n'utilise pas l'appli »). Toucher un jour = poser / retirer ; « Poser une période » (Du … au …,
  les repos du planning ne sont pas posés). Règles de l'utilisateur : **26 jours** par année civile (compteur animé, barre ;
  décomptés : jours posés + tombée de nuit incluse + congés CA/C déjà au planning, sauf repos R/RF… posés par erreur) ;
  **tombée de nuit qui suit une période de vacances incluse d'office** (`leaveSet`, calculée, pas stockée ; cadre pointillé) ;
  **3 COA max en congé le même jour = simple information** (`coaOff` : CA/C des autres COA d'après le planning + moi > 3 →
  cadre rouge, pastille du nombre de COA déjà en congé sur chaque jour). Périodes regroupées à travers les repos
  (`leavePeriods`), corbeille par période, « Envoyer ma demande » (texte via feuille de partage, sinon copie).
  **Appui long (300 ms) puis glisser** = plusieurs jours d'un geste (suivi par événements tactiles touchstart/move/end, souris
  sur ordinateur ; `touchmove` bloqué pendant le glisser ; le 1er jour décide poser / retirer ; bouger avant 300 ms =
  défilement normal). **Changer de mois en glissant : seulement un geste vif (< 300 ms, > 70 px), jamais après un appui long**
  (signalé : le glisser changeait souvent de mois ; flèches ‹ › toujours là).
  **Propositions** (demandé « comme une IA » ; calcul local, `leaveSuggest`) : pour 1 / 3 / 5 / 10 jours travaillés posés à la
  suite (`mh_leave_n`), repos d'affilée obtenu (repos et congés autour) ÷ coût (posés + tombée de nuit incluse), jours à 3 COA
  écartés, budget de 26 respecté, 4 propositions sans chevauchement, bouton « Poser ». **Paysage** (`orientation: landscape`,
  hauteur ≤ 540 px) : calendrier à droite (`.leave-cal`, sticky, cases compactes), compteur et listes à gauche, en-tête de
  l'appli masqué, onglets sans libellés (signalé : on ne voyait pas jour, date et décompte ensemble).
  **Imprimer / PDF** (demandé) : bouton `#leavePrint` à côté de « Envoyer ma demande » et bouton imprimante du haut (`#calPrint`,
  visible dans cet onglet, ouvre directement `printLeave`) → une page A4 portrait : compteur, tableau des périodes (jours,
  remarques : au planning, tombée de nuit incluse, déjà 3 COA), l'année affichée en 12 petits mois (posé vert plein, Tn
  pointillé, congé au planning vert clair, repos hachuré, férié souligné rouge).
  **CA ou RC** (demandé : « on peut poser des RC après des CA ») : boutons « Je pose : CA / RC » au-dessus du mois (`#leaveMode`,
  `mh_leave_mode`) ; `mh_leave.days[k]` = 1 (CA) ou 'RC' ; toucher / glisser / période posent le type choisi (toucher un CA en
  mode RC le change en RC). RC = bleu canard (#1f8a9e), petite mention « RC » sur la case, **non décomptées** des 26 jours
  (`leaveCounts`), comptées à part (« + N RC posées »), dans les périodes (« 2 jours CA + 3 RC »), la demande et l'impression.
  Les propositions posent des CA.
  Hypothèses à confirmer : année civile, repos non décomptés.
- **Bouton « Importer » en haut** (19 nov. 2026, demandé : récupérer le tableau plus vite ; automatisation par le Mac écartée,
  « je ne souhaite pas laisser mon Mac allumé ») : `#quickImport` à côté de l'imprimante (onglets Planning et Équipe) →
  `quickImport()` ouvre directement le choix du fichier (« Récents » sur iPhone) puis `goTo('import')` (aperçu + « Envoyer à
  l'équipe »). Mis en évidence (plein + pulsation, `.due`) quand le rappel du 20 est affiché ; le rappel `#calRemind` ouvre aussi
  le choix du fichier. Icône seule si les trois boutons du haut sont là (≤ 430 px), sinon le titre passait sur deux lignes.
  Lecture automatique d'un dossier impossible sur iPhone (le navigateur l'interdit).
- **Boîte à outils COA : totalement dissociée du Planning** (20 nov. 2026, demandé par l'utilisateur). Appli à part
  (dépôt `Outil-COA`, organisation séparée). **Aucun lien, aucune mention, aucune carte vers elle dans le Planning** :
  carte Réglages, ligne du mode d'emploi, icône `i-tool` et ancien dossier de redirection `outils/` supprimés. Ne pas les remettre.
  **Le sw.js du Planning ne purge que les caches `mh-*`** (ne jamais effacer ceux d'une autre appli du même domaine).
- Écarté par l'utilisateur : « Partager → Planning COA » sur Android.
- UID `.ics` stable par jour et par agent : réimporter met à jour au lieu de dupliquer.
- **Rééquilibrage des boutons (25 nov. 2026, demandé par l'utilisateur après la même passe sur la Boîte à outils COA)** :
  audit automatique de chaque onglet à 390 et 320 px (rangées de boutons : largeurs, hauteurs, retours à la ligne, textes
  tronqués, débordement). Corrigé : Congés → « Poser une période » (dates alignées `.lr-dates`, Poser / Retirer égaux
  `.lr-btns`), « Envoyer ma demande » / « Imprimer / PDF » l'un sous l'autre pleine largeur (côte à côte, les deux passaient
  sur 2 lignes) ; Réglages → « Ajouter un code » / « Réinitialiser » et « Sauvegarder » / « Restaurer » de même largeur, sur
  une ligne même à 320 px (texte un peu réduit sous 350 px). Rien à corriger dans Planning, Liste, Équipe (aucun débordement).
- **Alertes de la Boîte à outils (26 nov. 2026, voulu par l'utilisateur : lien volontaire avec la Boîte à outils COA,
  dépôt planning-equipe-COA/Outil-COA)** : carte Réglages `#coaCard` (`renderCoaCard`). L'agent colle le code de liaison
  (16 caractères A-H J-N P-Z 2-9, affiché XXXX-XXXX-XXXX-XXXX) donné par la Boîte à outils (Réglages → Notifications →
  « Seulement en service » → « Planning COA »). `coaSync` (appelé après `renderPreview` dans le rendu du calendrier, donc à
  chaque nouveau planning / changement de « Je suis » / de codes) calcule mes services à heures (`buildEvents` withHours,
  codes non « journée entière » : M, S, N, J… selon `state.codes`), de l'avant-veille à +62 j, nuit = fin le lendemain, et les
  envoie à `https://coa-notam.k8ggjsddnp.workers.dev/?push=shifts` { link, src: 'planning', win: [[début ms, fin ms]] } :
  **aucun nom ni code de service**. Renvoi seulement si la liste change ou toutes les 12 h (`mh_coa_sent`). Clés `mh_coa_link`,
  `mh_coa_sent`. Testé avec exemple-planning.xls (créneaux = planning affiché, aucun envoi au rechargement sans changement).
- **Aujourd'hui qui pulse** (14 déc. 2026, demandé « pour une meilleure visibilité ») : vue Mois = toute la case respire dans la
  couleur du service (`@keyframes todayCell`, fond 14 % → 48 %, contour 2 px, halo 9 px ; renforcé le même jour : « encore trop discret »), numéro qui grossit légèrement (`todayNum`) ; vue Liste =
  fond qui se teinte + halo autour du cadre `.today-box` (`todayBox`) ; 1,6 s ; immobile avec « réduire les animations » et à l'impression.
  **Point du 14 déc. 2026** — fait : pulsation du jour actuel, renforcée puis validée par Raph (sw v114). Reste à faire : rien en attente. Sur iPhone : toucher
  « Afficher » sur le bandeau de nouvelle version ; si rien ne bouge, vérifier Réglages iPhone → Accessibilité → Mouvement →
  « Réduire les animations » (coupe volontairement la pulsation).
- **Lien avec Desiderata COA** (28 déc. 2026, demandé ; appli à part, dépôt `planning-equipe-COA/desiderata-coa`, même code
  d'équipe, tableau chiffré `donnees/desiderata.enc`) : encadré `#desiBox` dans Congés, sous « Poser une période » :
  « Reprendre mes desiderata » (`desiImport` : `T.fetchFile` + `T.decrypt`, personne trouvée par nom exact puis nom de base
  sans accents ni contrat, `desiPerson` ; périodes `entries` + `extras` sauf `pass`, RC gardées en RC ; repos du planning sauf
  Tn et congés déjà au planning non posés, jours posés à la main jamais touchés), « Ouvrir Desiderata » (lien), « Retirer les
  jours repris des desiderata » (`desiClear`). `leave.desi` { AAAAMMJJ: 1 } = jours repris (remplacés à chaque reprise),
  `desiAt`, `desiN`. Adresse `?desi=1` (reprendre) / `?desi=0` (retirer) ouvre l'onglet Congés et le fait : boutons « Mettre
  dans / Retirer de Planning PCE » de Desiderata (Mes congés). Sur iPhone, un lien ouvre Safari (stockage séparé de l'icône) :
  sans code d'équipe, message « ouvre Planning PCE depuis son icône ». Testé (navigateur, faux tableau chiffré, sw v116).
- **Congé principal** (28 déc. 2026, info RH transmise par Raph) : au moins 2 semaines civiles d'affilée (lundi → dimanche
  suivant) entre le 1er mai et le 31 octobre. Raph a confirmé : **R, RF et ATT restent non décomptés** (compteur inchangé),
  **simple information**. `C.principalLeave(y, off, leave)` (testé) → ligne `#leavePrinc` sous le compteur de Congés (année
  affichée) : jours posés + Tn incluse + congés au planning, repos du planning dans la période ; vert si fait, orange sinon.
  Même règle dans Desiderata COA.
  **Point du 28 déc. 2026** — fait : import de plusieurs mois non consécutifs corrigé (février effacé), testé sur les vrais
  tableaux (sw v115). Sur iPhone : « Afficher » sur le bandeau de nouvelle version, puis réimporter février seul et
  « Envoyer à l'équipe » (ou carte équipe → « Versions précédentes » → restaurer une version d'avant l'import). Lien Desiderata ↔ Planning fait (sw v116) : sur iPhone,
  tester « Reprendre mes desiderata » depuis l'icône Planning une fois des congés posés dans Desiderata. Congé principal ajouté (sw v117). Reste à faire : rien.
