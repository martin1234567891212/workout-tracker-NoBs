// Language. The app is written in English; Norwegian is applied to what is shown on screen, never to saved data.
let LANG = null;
try { LANG = localStorage.getItem('nobs-lang'); } catch { }
const NB = LANG === 'nb' || LANG === 'he', LOC = { nb: 'nb-NO', he: 'he-IL' }[LANG] || 'en-GB'; // NB: the screen is being translated
const NOUN = { day: ['dag', 'dager'], week: ['uke', 'uker'], set: ['sett', 'sett'], exercise: ['øvelse', 'øvelser'], line: ['linje', 'linjer'], 'logged exercise': ['logget øvelse', 'loggede øvelser'], interval: ['intervall', 'intervaller'] };
const flag = (box, body) => `<svg class="flag" viewBox="${box}" aria-hidden="true">${body}</svg>`;
const FLAGS = [ // drawn, because Windows has no flag emoji
  ['nb', 'Norsk', flag('0 0 22 16', '<path fill="#ba0c2f" d="M0 0h22v16H0z"/><path stroke="#fff" stroke-width="4" d="M8 0v16M0 8h22"/><path stroke="#00205b" stroke-width="2" d="M8 0v16M0 8h22"/>')],
  ['en', 'English', flag('0 0 60 40', '<path fill="#012169" d="M0 0h60v40H0z"/><path stroke="#fff" stroke-width="8" d="M0 0l60 40M60 0L0 40"/><path stroke="#c8102e" stroke-width="3" d="M0 0l60 40M60 0L0 40"/><path stroke="#fff" stroke-width="13" d="M30 0v40M0 20h60"/><path stroke="#c8102e" stroke-width="8" d="M30 0v40M0 20h60"/>')],
  ['he', 'עברית', flag('0 0 22 16', '<path fill="#fff" d="M0 0h22v16H0z"/><path fill="#0038b8" d="M0 1.5h22v2H0zM0 12.5h22v2H0z"/><path fill="none" stroke="#0038b8" stroke-width=".7" d="M11 5l2.6 4.5H8.4zM11 11L8.4 6.500h5.2z"/>')]
];
function setLang(v) { try { localStorage.setItem('nobs-lang', v); } catch { } location.reload(); }

// Exercise names. Saved data keeps the English name, so friends with different languages still match up.
const EXN = new Map(`Bench press|Benkpress
Incline bench press|Skrå benkpress
Decline bench press|Benkpress med hodet ned
Close-grip bench press|Smal benkpress
Dumbbell bench press|Benkpress med manualer
Incline dumbbell press|Skrå benkpress med manualer
Dumbbell fly|Flyes med manualer
Incline dumbbell fly|Skrå flyes med manualer
Cable fly|Flyes i kabel
Low-to-high cable fly|Flyes i kabel nedenfra og opp
Chest press machine|Brystpresse (maskin)
Incline chest press machine|Skrå brystpresse (maskin)
Pec deck|Brystmaskin, armene samles
Smith machine bench press|Benkpress i Smith-maskin
Push-up|Armhevinger
Incline push-up|Armhevinger med hendene høyt
Decline push-up|Armhevinger med beina høyt
Diamond push-up|Smale armhevinger
Dip|Dips
Deadlift|Markløft
Barbell row|Roing med stang
Pendlay row|Roing fra gulvet med stang
Rack pull|Markløft fra stativ
T-bar row|T-stang roing
Yates row|Roing med stang, underhåndsgrep
Dumbbell pullover|Pullover med manual
Dumbbell row|Roing med manual
Chest-supported dumbbell row|Roing med manualer, brystet mot benk
Lat pulldown|Nedtrekk
Close-grip lat pulldown|Smalt nedtrekk
Straight-arm pulldown|Nedtrekk med strake armer
Seated cable row|Sittende roing i kabel
Single-arm cable row|Enarms roing i kabel
Row machine|Romaskin for rygg
High row machine|Høy roing (maskin)
Assisted pull-up machine|Kroppsheving med hjelp (maskin)
Back extension|Rygghev
Pull-up|Kroppsheving
Chin-up|Kroppsheving, hendene mot deg
Inverted row|Liggende kroppsroing
Barbell shrug|Skuldertrekk med stang
Dumbbell shrug|Skuldertrekk med manualer
Overhead press|Skulderpress over hodet
Push press|Skulderpress med fraspark
Upright row|Stående roing opp til haka
Behind-the-neck press|Press bak nakken
Seated dumbbell press|Sittende skulderpress med manualer
Arnold press|Arnold-press
Lateral raise|Sidehev
Front raise|Fronthev
Rear delt fly|Omvendte flyes
Cable lateral raise|Sidehev i kabel
Face pull|Trekk mot ansiktet
Shoulder press machine|Skulderpresse (maskin)
Lateral raise machine|Sidehev (maskin)
Reverse pec deck|Omvendt brystmaskin, bakside skulder
Smith machine shoulder press|Skulderpress i Smith-maskin
Landmine press|Skråpress med stang i hjørnet
Pike push-up|Armhevinger med rumpa i været
Handstand push-up|Armhevinger i håndstående
Handstand hold|Stå på hendene
Biceps curl|Bicepscurl
Barbell curl|Bicepscurl med stang
EZ-bar curl|Bicepscurl med bøyd stang
Hammer curl|Hammercurl
Incline dumbbell curl|Bicepscurl på skrå benk
Concentration curl|Sittende enarms bicepscurl
Preacher curl|Bicepscurl på skråpute
Preacher curl machine|Bicepscurl (maskin)
Cable curl|Bicepscurl i kabel
Rope hammer curl|Hammercurl med tau
Triceps pushdown|Triceps nedpress
Rope pushdown|Triceps nedpress med tau
Overhead cable extension|Triceps over hodet i kabel
Overhead dumbbell extension|Triceps over hodet med manual
Skull crusher|Liggende tricepspress
Triceps kickback|Triceps bakoverspark med manual
Triceps extension machine|Tricepsmaskin
Bench dip|Dips mot benk
Wrist curl|Håndleddscurl
Reverse curl|Bicepscurl med overhåndsgrep
Reverse wrist curl|Omvendt håndleddscurl
Squat|Knebøy
Front squat|Frontbøy
Box squat|Knebøy til kasse
Goblet squat|Knebøy med vekt foran brystet
Hack squat|Hack-knebøy (maskin)
Smith machine squat|Knebøy i Smith-maskin
Leg press|Beinpress
Leg extension|Beinspark
Bulgarian split squat|Utfall med bakre fot på benk
Dumbbell lunge|Utfall med manualer
Walking lunge|Gående utfall
Reverse lunge|Utfall bakover
Step-up|Steg opp på kasse
Romanian deadlift|Rumensk markløft
Dumbbell Romanian deadlift|Rumensk markløft med manualer
Stiff-leg deadlift|Strak markløft
Sumo deadlift|Sumomarkløft
Trap bar deadlift|Markløft med sekskantstang
Good morning|Foroverbøy med stang på ryggen
Lying leg curl|Liggende lårcurl
Seated leg curl|Sittende lårcurl
Standing calf raise|Stående tåhev
Seated calf raise|Sittende tåhev
Leg press calf raise|Tåhev i beinpressen
Hip adduction machine|Innside lår (maskin)
Bodyweight squat|Knebøy uten vekt
Lunge|Utfall
Jump squat|Knebøy med hopp
Pistol squat|Knebøy på ett bein
Nordic curl|Nordisk hamstring
Glute-ham raise|Hamstringhev
Standing leg curl|Stående lårcurl
Donkey calf raise|Tåhev foroverbøyd
Calf raise|Tåhev
Wall sit|90 grader mot veggen
Hip thrust|Hofteløft med stang
Smith machine hip thrust|Hofteløft i Smith-maskin
Hip thrust machine|Hofteløft (maskin)
Cable pull-through|Hoftestrekk i kabel
Cable kickback|Bakoverspark i kabel
Glute kickback machine|Bakoverspark (maskin)
Hip abduction machine|Utside hofte (maskin)
Kettlebell swing|Kettlebell-sving
Glute bridge|Seteløft
Single-leg glute bridge|Seteløft på ett bein
Sit-up|Situps
Crunch|Magekrøll
Bicycle crunch|Sykkelcrunch
Leg raise|Liggende beinhev
Reverse crunch|Omvendt magekrøll
Hanging leg raise|Hengende beinhev
Hanging knee raise|Hengende knehev
Russian twist|Sittende mageroterring
Mountain climber|Fjellklatrer
Dead bug|Død bille
Bird dog|Motsatt arm og bein på alle fire
Ab wheel rollout|Magehjul
Plank|Planke
Side plank|Sideplanke
Hollow hold|Båtstilling på ryggen
L-sit|L-sitt
Cable crunch|Magekrøll i kabel
Pallof press|Press mot vridning i kabel
Woodchopper|Vedhogger
Ab crunch machine|Magemaskin
Power clean|Frivending
Clean and jerk|Støt
Snatch|Rykk
Thruster|Knebøy med press
Kettlebell clean and press|Kettlebell, løft og press
Kettlebell snatch|Kettlebell-rykk
Turkish get-up|Reise seg med vekt over hodet
Farmer's carry|Bæregange med vekter
Burpee|Burpees
Jumping jack|Sprellemann
Dead hang|Henge i stang
Running|Løping
Treadmill|Tredemølle
Walking|Gåtur
Incline walk|Gå i motbakke
Hiking|Fjelltur
Cycling|Sykling
Exercise bike|Treningssykkel
Rowing|Romaskin, kondisjon
Ski machine|Skimaskin
Cross trainer|Ellipsemaskin
Swimming|Svømming
Stair climber|Trappemaskin
Skipping rope|Hoppetau
Football|Fotball
Yoga|Yoga
Pilates|Pilates
Spinning|Spinning
HIIT class|Intervalltime
Circuit training|Sirkeltrening
Boxing|Boksing
Martial arts|Kampsport
Dance class|Dansetime
Climbing|Klatring
Basketball|Basketball
Tennis|Tennis
Padel|Padel
Badminton|Badminton
Rugby|Rugby
Skiing|Ski
Stretching|Tøying`.split('\n').map(l => l.split('|')));

// one "English|Norsk" per line
const WORDS = `Settings|Innstillinger
Cancel|Avbryt
Sample data, so you can look around|Eksempeldata, så du kan se deg rundt
Start again|Start på nytt
Leave|Forlat
Today|I dag
today|i dag
Yesterday|I går
yesterday|i går
Tomorrow|I morgen
tomorrow|i morgen
Routines|Rutiner
Progress|Fremgang
Friends|Venner
Resume|Fortsett
Workout|Økt
Empty bar|Tom stang
Resume workout|Fortsett økta
Start workout|Start økta
Done for today|Ferdig for i dag
Rest day|Hviledag
Ready when you are|Klar når du er
Nothing scheduled. Train anyway if you like.|Ingenting planlagt. Tren likevel hvis du vil.
Start logging now, or set up a routine first.|Begynn å logge nå, eller lag en rutine først.
Start another workout|Start en økt til
Start a workout|Start en økt
✓ Done|✓ Ferdig
Not done|Ikke gjort
Coming|Kommer
Recent workouts|Siste økter
Night|God natt
Morning|God morgen
Afternoon|God ettermiddag
Evening|God kveld
Permanent routines|Faste opplegg
Training together|Trener sammen
Weekly goal hit|Ukesmålet er nådd
Hit your goal this week to start a streak.|Nå målet denne uka for å starte en rekke.
See all|Se alle
Your finished workouts show up here.|Fullførte økter vises her.
Record|Rekord
You already have a workout open|Du har allerede en økt i gang
Throw it away and start|Kast den og start
Keep it|Behold den
Last time|Sist
First time logging this|Første gang du logger denne
Minutes|Minutter
Effort (1 to 10)|Innsats (1 til 10)
Done. Tap to undo|Ferdig. Trykk for å angre
Mark as done|Merk som ferdig
Set|Sett
Done|Ferdig
Secs|Sek
Reps|Reps
Weight|Vekt
Seconds|Sekunder
Remove set|Fjern sett
Add set|Legg til sett
Add exercise|Legg til øvelse
Cancel editing|Avbryt redigering
Hide workout|Skjul økta
Save|Lagre
Finish|Fullfør
What’s first?|Hva er først?
Add an exercise. If you’ve done it before, your last numbers come with it.|Legg til en øvelse. Har du gjort den før, følger de siste tallene med.
Discard workout|Forkast økta
Enter the distance. Use 0 if you only timed it.|Skriv inn distansen. Bruk 0 hvis du bare tok tiden.
Enter how many minutes it took.|Skriv inn hvor mange minutter det tok.
Check the time. The limit is 24 hours.|Sjekk tiden. Grensen er 24 timer.
Effort goes from 1 to 10.|Innsats går fra 1 til 10.
Enter the weight first.|Skriv inn vekten først.
Enter at least 1 second.|Skriv inn minst 1 sekund.
Enter at least 1 rep.|Skriv inn minst 1 rep.
Rest over. Next set.|Pausen er over. Neste sett.
Skip|Hopp over
Tick off at least one set first.|Huk av minst ett sett først.
Go back|Gå tilbake
Leave out|Utelat
Finish workout?|Fullføre økta?
Name|Navn
Save workout|Lagre økta
Keep training|Tren videre
Workout saved|Økta er lagret
Saved. Your friends won’t see it as done until you’re back online.|Lagret. Vennene dine ser den ikke som gjort før du er på nett igjen.
See details|Se detaljer
New record|Ny rekord
Records|Rekorder
Save as a routine|Lagre som rutine
Edit|Rediger
Do this workout again|Gjør denne økta igjen
Delete workout|Slett økta
Close|Lukk
All|Alle
Mine|Mine
Delete|Slett
Add my own exercise|Lag din egen øvelse
You do these most|Du gjør disse mest
Everything|Alt
Muscle group|Muskelgruppe
Edit exercise|Rediger øvelse
What do you track?|Hva vil du måle?
Weight and reps|Vekt og reps
Reps only|Bare reps
Time held|Tid holdt
Distance and time|Distanse og tid
Minutes and effort|Minutter og innsats
My exercises|Mine øvelser
Save changes|Lagre endringer
Delete exercise|Slett øvelsen
Make a routine|Lag en rutine
Import a plan (PDF or text)|Importer en plan (PDF eller tekst)
Programmes|Programmer
Start|Start
Not scheduled|Ikke planlagt
A routine is a list of exercises you repeat. Make your own, or start from a programme below.|En rutine er en liste med øvelser du gjentar. Lag din egen, eller start med et program under.
Move up|Flytt opp
Move down|Flytt ned
Remove|Fjern
Sets|Sett
Rest (secs)|Pause (sek)
Routine name|Navn på rutinen
Exercises|Øvelser
Days|Dager
On these days it’s waiting for you on Today.|Disse dagene ligger den klar på forsiden.
Delete routine|Slett rutinen
No exercises yet.|Ingen øvelser ennå.
Duplicate routine|Kopier rutinen
Overview|Oversikt
History|Historikk
PR|PR
Nothing to show yet|Ingenting å vise ennå
Finish one workout and your calendar, records and charts start here.|Fullfør én økt, så starter kalender, rekorder og grafer her.
Add a past workout|Legg til en tidligere økt
Days trained each week|Treningsdager per uke
Working sets, last 7 days|Arbeidssett, siste 7 dager
Latest records|Siste rekorder
Previous month|Forrige måned
Next month|Neste måned
Now|Nå
No sets logged in the last week.|Ingen sett logget den siste uka.
Beat a previous best and it’s listed here.|Slå en tidligere bestenotering, så vises den her.
Log a lift and your best shows up here.|Logg et løft, så vises det beste her.
Show older workouts|Vis eldre økter
Strength|Styrke
Top weight|Tyngste vekt
Volume|Volum
Best set|Beste sett
Total|Totalt
Distance|Distanse
No longer in your list|Ikke lenger i lista di
Log this once and your chart starts here.|Logg denne én gang, så starter grafen her.
Every session|Alle økter
Your estimated one-rep max, from sets of 12 reps or fewer. More reps at the same weight counts as progress.|Anslått maks på én rep, fra sett med 12 reps eller færre. Flere reps på samme vekt teller som fremgang.
Nothing to chart for this yet|Ingenting å tegne graf av ennå
No fixed day|Ingen fast dag
Fixed days (optional)|Faste dager (valgfritt)
Swap the exercises for one of your routines|Bytt øvelsene med en av rutinene dine
Keep as it is|Behold som den er
Stop sharing this|Slutt å dele denne
Coming up|Kommende
You can’t come|Du kan ikke komme
can’t come|kan ikke komme
Can’t come|Kan ikke komme
Everyone’s in|Alle er med
I’m in|Jeg er med
I can’t come|Jeg kan ikke komme
You|Deg
Former member|Tidligere medlem
Goal|Mål
Improved|Forbedring
How much of their own weekly goal each person has hit this month.|Hvor mye av sitt eget ukesmål hver har nådd denne måneden.
Exercises where they’ve beaten their best from before this month.|Øvelser der de har slått sin beste fra før denne måneden.
Days trained this month.|Treningsdager denne måneden.
Train with people you know|Tren med folk du kjenner
Plan workouts together, see who’s keeping to their goal and share your history with the people you choose.|Planlegg økter sammen, se hvem som holder målet, og del historikken din med dem du velger.
Create an account|Lag en konto
Log in|Logg inn
Loading your friends|Henter vennene dine
Try again|Prøv igjen
You need a connection to see your friends.|Du må være på nett for å se vennene dine.
Friend requests|Venneforespørsler
Decline|Avslå
Accept|Godta
This month|Denne måneden
Train together|Tren sammen
Make a permanent routine|Lag et fast opplegg
Plan a one-time workout|Planlegg én enkelt økt
What friends did|Hva vennene har gjort
Your friends|Vennene dine
Find someone|Finn noen
Search by name|Søk etter navn
Search members by name|Søk etter medlemmer
You see workouts here from friends who share their history with you.|Her ser du økter fra venner som deler historikken sin med deg.
No friends added yet. Search for someone by name.|Ingen venner ennå. Søk etter noen med navnet.
hasn’t replied yet|har ikke svart ennå
Type at least two letters.|Skriv minst to bokstaver.
Search works once you have an account.|Søk virker når du har en konto.
No one new by that name.|Ingen nye med det navnet.
Add|Legg til
They can see every workout until you switch this off.|De kan se alle øktene til du skrur dette av.
Their workouts|Øktene deres
Remove friend|Fjern venn
Block|Blokker
Report|Rapporter
Partly done|Delvis gjort
Not yet|Ikke ennå
You can start this on the day.|Du kan starte den på selve dagen.
I’m coming after all|Jeg kommer likevel
Delete all repeats|Slett alle gjentakelser
Training|Trening
Weekly goal|Ukesmål
During a workout|Under økta
Rest time|Pausetid
Look|Utseende
Language|Språk
Reminders|Påminnelser
Adds your scheduled days to your phone’s calendar, with an alert 30 minutes before.|Legger treningsdagene i kalenderen på mobilen, med varsel 30 minutter før.
Time|Tid
Add to calendar|Legg i kalenderen
Your data|Dine data
Export for a spreadsheet|Eksporter til regneark
Download a backup|Last ned en kopi
Restore a backup|Hent tilbake en kopi
Delete all my workouts|Slett alle øktene mine
Account|Konto
One day|Én dag
Start the rest timer after each set|Start pausetimer etter hvert sett
Sound when rest ends|Lyd når pausen er over
Only while Spotter is open on screen|Bare når Spotter er åpen på skjermen
Vibrate|Vibrasjon
Android only|Bare Android
Keep the screen on|Hold skjermen på
Match phone|Følg mobilen
Light|Lyst
Dark|Mørkt
Your name|Navnet ditt
Save name|Lagre navnet
Other members can find you by name and see your monthly scores. They can’t see your workouts unless you share them.|Andre medlemmer kan finne deg på navn og se månedspoengene dine. De ser ikke øktene dine med mindre du deler dem.
Change password|Bytt passord
Log out|Logg ut
Delete my account|Slett kontoen min
You’re looking at a sample account.|Du ser på en eksempelkonto.
Your workouts are only on this phone. Create an account to back them up.|Øktene ligger bare på denne mobilen. Lag en konto for å lagre dem på nett.
Choose a new password|Velg nytt passord
New password|Nytt passord
Save password|Lagre passordet
This preview can’t download files, so copy it instead.|Denne forhåndsvisningen kan ikke laste ned filer, så kopier i stedet.
Copy|Kopier
Type DELETE to confirm|Skriv DELETE for å bekrefte
Type DELETE to confirm.|Skriv DELETE for å bekrefte.
Reset password|Tilbakestill passord
The gym tracker that remembers every set, so you always know what to beat.|Treningsappen som husker hvert sett, så du alltid vet hva du skal slå.
Log a set with one tap|Logg et sett med ett trykk
Follow a programme or build your own|Følg et program eller lag ditt eget
Works with no signal|Virker uten dekning
Use without an account|Bruk uten konto
Look around with sample data|Se deg rundt med eksempeldata
Invite code|Invitasjonskode
You need a code from someone already on Spotter. No code? Go back and use it without an account.|Du trenger en kode fra noen som allerede bruker Spotter. Ingen kode? Gå tilbake og bruk appen uten konto.
Email|E-post
We’ll email you a link to choose a new one.|Vi sender deg en lenke på e-post så du kan velge et nytt.
Password|Passord
Send link|Send lenke
Create account|Lag konto
Forgot your password?|Glemt passordet?
One more thing|En ting til
You’re signed in. Enter your name and invite code to finish.|Du er logget inn. Skriv navn og invitasjonskode for å fullføre.
Join|Bli med
That name isn’t allowed. Pick another.|Det navnet er ikke lov. Velg et annet.
One moment|Et øyeblikk
Almost there. Open the link we emailed you, then log in.|Nesten der. Åpne lenken vi sendte deg, og logg inn.
If that email has an account, a reset link is on its way.|Har e-posten en konto, er en lenke på vei.
Set up your training|Sett opp treningen
How many days a week?|Hvor mange dager i uka?
Units|Enheter
Start with a programme|Start med et program
Start using Spotter|Begynn å bruke Spotter
I’ll build my own|Jeg lager min egen
Start with an empty list|Start med tom liste
Start an empty workout|Start en tom økt
Date|Dato
Based on|Basert på
Empty workout|Tom økt
Continue|Fortsett
Pick today or a date in the past.|Velg i dag eller en tidligere dato.
Is that right?|Stemmer det?
Yes, log it|Ja, logg det
Change it|Endre
Every set is done. Add one, or untick one to change it.|Alle sett er ferdige. Legg til et, eller fjern haken for å endre.
Warm-ups don’t count towards records or volume.|Oppvarming teller ikke i rekorder eller volum.
Make it a working set|Gjør til arbeidssett
Make it a warm-up|Gjør til oppvarming
Set removed|Settet er fjernet
Undo|Angre
Note|Notat
Swap for another exercise|Bytt til en annen øvelse
Remove from workout|Fjern fra økta
Rest after each set (seconds)|Pause etter hvert sett (sekunder)
Track added weight|Mål ekstra vekt
Discard this workout?|Forkaste økta?
Everything in it will be lost.|Alt i den går tapt.
Leave without saving?|Forlate uten å lagre?
Your changes to this workout will be lost.|Endringene i økta går tapt.
Keep editing|Fortsett å redigere
Workout details|Om økta
Delete this workout?|Slette økta?
Workout deleted|Økta er slettet
Routine updated|Rutinen er oppdatert
That’s already in this routine.|Den er allerede i rutinen.
That’s already in this workout. Add a set to it instead.|Den er allerede i økta. Legg til et sett i stedet.
Give it a name.|Gi den et navn.
There’s already an exercise with that name.|Det finnes allerede en øvelse med det navnet.
Exercise saved|Øvelsen er lagret
Workouts you’ve already logged keep it. It comes out of your list and your routines.|Økter du har logget beholder den. Den fjernes fra lista og rutinene dine.
Exercise deleted|Øvelsen er slettet
Give your routine a name.|Gi rutinen et navn.
Add at least one exercise.|Legg til minst én øvelse.
Routine saved|Rutinen er lagret
Your changes to this routine will be lost.|Endringene i rutinen går tapt.
Delete this routine?|Slette rutinen?
Workouts you’ve logged with it stay in your history.|Økter du har logget med den blir i historikken.
Use this programme|Bruk dette programmet
Programme added|Programmet er lagt til
Request sent|Forespørsel sendt
They stop seeing your workouts and leave your leaderboard. They aren’t told.|De ser ikke øktene dine lenger og forsvinner fra lista. De får ikke beskjed.
They’re removed as a friend and can’t send you requests.|De fjernes som venn og kan ikke sende deg forespørsler.
Blocked|Blokkert
What happened?|Hva skjedde?
Send report|Send rapport
Say what happened.|Fortell hva som skjedde.
Report sent|Rapporten er sendt
Planning works once you have an account.|Planlegging virker når du har en konto.
Add a friend first.|Legg til en venn først.
Make a routine first, then plan it with friends.|Lag en rutine først, så kan du planlegge den med venner.
Plan a workout with friends|Planlegg en økt med venner
Day|Dag
Routine|Rutine
Repeat on|Gjenta på
For how long|Hvor lenge
Until we stop|Til vi stopper
Leave the days unticked to use the day you picked.|La dagene stå tomme for å bruke datoen du valgte.
Who’s coming?|Hvem blir med?
Save plan|Lagre planen
Pick today or later.|Velg i dag eller senere.
Choose at least one friend.|Velg minst én venn.
Permanent routine saved|Det faste opplegget er lagret
Make a permanent routine|Lag et fast opplegg
Plan saved. It’s on your friends’ Today screen.|Planen er lagret. Den ligger på forsiden til vennene dine.
You’re in|Du er med
Marked as not coming|Merket som kommer ikke
Delete all repeats?|Slette alle gjentakelser?
Every upcoming day in this plan disappears for everyone.|Alle kommende dager i planen forsvinner for alle.
Delete all|Slett alle
This works once you have an account.|Dette virker når du har en konto.
Make a routine first, then share it.|Lag en rutine først, så kan du dele den.
With|Med
Stop sharing this?|Slutte å dele denne?
It disappears for everyone in it. Logged workouts stay.|Den forsvinner for alle. Loggede økter blir.
Stop sharing|Slutt å dele
Delete this plan?|Slette planen?
It disappears for everyone you invited.|Den forsvinner for alle du inviterte.
Delete plan|Slett planen
Enter a name.|Skriv inn et navn.
You need a connection to change your name.|Du må være på nett for å bytte navn.
Name saved|Navnet er lagret
You need a connection to change your password.|Du må være på nett for å bytte passord.
Use 8 characters or more.|Bruk minst 8 tegn.
Password changed|Passordet er byttet
Log out now?|Logge ut nå?
You have a workout in progress. If you log out you’ll lose it.|Du har en økt i gang. Logger du ut, mister du den.
Some changes haven’t been backed up yet. If you log out you’ll lose them.|Noen endringer er ikke lagret på nett. Logger du ut, mister du dem.
Log out anyway|Logg ut likevel
Stay logged in|Forbli innlogget
Delete your account?|Slette kontoen?
This removes your account, workouts, routines and friends for good. It can’t be undone. Download a backup first if you want one.|Dette sletter konto, økter, rutiner og venner for godt. Det kan ikke angres. Last ned en kopi først hvis du vil.
Account deleted|Kontoen er slettet
There’s nothing to delete.|Det er ingenting å slette.
Delete all your workouts?|Slette alle øktene?
Delete all workouts|Slett alle økter
All workouts deleted|Alle økter er slettet
Copied|Kopiert
Schedule a routine first, under Routines.|Sett en rutine på en dag først, under Rutiner.
Exercises updated|Øvelsene er oppdatert
Enter the bar’s weight.|Skriv inn vekten på stanga.
Sharing on|Deling på
Sharing off|Deling av
That file isn’t a Spotter backup.|Den filen er ikke en Spotter-kopi.
No workouts found in that file.|Fant ingen økter i filen.
You already have everything in that backup.|Du har allerede alt i den kopien.
Restore this backup?|Hente tilbake denne kopien?
Restore|Hent tilbake
Backup restored|Kopien er hentet tilbake
Imported plan|Importert plan
Import a plan|Importer en plan
Choose a PDF or text file, or paste the plan below. You check it before anything is saved.|Velg en PDF eller tekstfil, eller lim inn planen under. Du sjekker den før noe lagres.
File|Fil
Plan|Plan
Read the plan|Les planen
Check the plan|Sjekk planen
Fix anything that was read wrong.|Rett det som ble lest feil.
Save as routines|Lagre som rutiner
Exercise|Øvelse
Not on the list. It will be added to your exercises.|Finnes ikke i lista. Den legges til blant øvelsene dine.
There’s nothing to save.|Det er ingenting å lagre.
I couldn’t find any lines like “Bench press 3x8”.|Fant ingen linjer som «Bench press 3x8».
That file is too big.|Filen er for stor.
Reading the file…|Leser filen …
No text found. A scanned or photographed PDF can’t be read.|Fant ingen tekst. En skannet eller fotografert PDF kan ikke leses.
File read. Tap “Read the plan”.|Filen er lest. Trykk «Les planen».
Couldn’t read that file. Check your connection, or paste the text instead.|Klarte ikke å lese filen. Sjekk nettet, eller lim inn teksten.
Log in again to back up.|Logg inn igjen for å lagre på nett.
This phone can’t save any more data. Download a backup in Settings.|Mobilen kan ikke lagre mer. Last ned en kopi i Innstillinger.
Heaviest ever|Tyngste noensinne
Strongest set ever|Sterkeste sett noensinne
Most weight ever|Mest vekt noensinne
Longest hold ever|Lengste hold noensinne
Most reps ever|Flest reps noensinne
Furthest ever|Lengst noensinne
Fastest pace ever|Raskeste tempo noensinne
The app couldn’t start the sign-in part. Reload the page and try again.|Appen klarte ikke å starte innloggingen. Last siden på nytt og prøv igjen.
No connection. Check your internet and try again.|Ingen forbindelse. Sjekk nettet og prøv igjen.
That email and password don’t match. Try again, or reset your password.|E-post og passord stemmer ikke. Prøv igjen, eller tilbakestill passordet.
There’s already an account with that email. Log in instead.|Det finnes allerede en konto med den e-posten. Logg inn i stedet.
Confirm your email first. Check your inbox for the link.|Bekreft e-posten først. Se etter lenken i innboksen.
Check the email address. It doesn’t look right.|Sjekk e-postadressen. Den ser ikke riktig ut.
Use a longer password: 8 characters or more.|Bruk et lengre passord: minst 8 tegn.
Too many tries. Wait a minute, then try again.|For mange forsøk. Vent et minutt og prøv igjen.
That invite code didn’t work. Check it with whoever sent it.|Invitasjonskoden virket ikke. Sjekk med den som sendte den.
Something went wrong. Try again.|Noe gikk galt. Prøv igjen.
Getting your workouts|Henter øktene dine
Bring your workouts with you?|Ta med øktene dine?
Add them|Legg til
Not now|Ikke nå
Switched account|Byttet konto
One workout couldn’t be backed up. Open it, check the numbers and save it again.|Én økt kunne ikke lagres på nett. Åpne den, sjekk tallene og lagre på nytt.
Sample account|Eksempelkonto
Saved on this phone only|Lagret bare på denne mobilen
Backing up|Lagrer
Saved on this phone, not backed up yet|Lagret på mobilen, ikke på nett ennå
All workouts backed up|Alle økter er lagret
Effort|Innsats
Warm-up|Oppvarming
Sunday|søndag
Monday|mandag
Tuesday|tirsdag
Wednesday|onsdag
Thursday|torsdag
Friday|fredag
Saturday|lørdag
Coleman back and shoulders 1|Coleman rygg og skuldre 1
Coleman legs 1|Coleman bein 1
Coleman chest and triceps 1|Coleman bryst og triceps 1
Coleman back and shoulders 2|Coleman rygg og skuldre 2
Coleman legs 2|Coleman bein 2
Coleman chest and triceps 2|Coleman bryst og triceps 2
Yates chest and biceps|Yates bryst og biceps
Yates back|Yates rygg
Yates shoulders and triceps|Yates skuldre og triceps
Yates legs|Yates bein
Cutler chest|Cutler bryst
Cutler back|Cutler rygg
Cutler arms|Cutler armer
Cutler shoulders and calves|Cutler skuldre og legger
Cutler legs|Cutler bein
Bumstead back|Bumstead rygg
Bumstead chest and biceps|Bumstead bryst og biceps
Bumstead hamstrings and glutes|Bumstead bakside lår og rumpe
Bumstead shoulders and triceps|Bumstead skuldre og triceps
Bumstead quads and calves|Bumstead framside lår og legger
Ronnie Coleman six-day split|Ronnie Coleman: seks dager
Dorian Yates four-day split|Dorian Yates: fire dager
Jay Cutler five-day split|Jay Cutler: fem dager
Chris Bumstead five-day split|Chris Bumstead: fem dager
Every muscle twice a week, heavy and with many sets.|Hver muskel to ganger i uka, tungt og med mange sett.
One hard session for each part of the body.|Én hard økt for hver del av kroppen.
One part of the body a day, with two rest days.|Én kroppsdel om dagen, med to hviledager.
Five days with a lot of sets.|Fem dager med mange sett.
Based on the split described by SetForSet. The exercises are typical picks, not a record of his own sessions, and the volume here is much lower than his.|Bygger på oppdelingen SetForSet beskriver. Øvelsene er typiske valg, ikke en logg fra hans egne økter, og det er langt færre sett her enn han tok.
Based on a Blood and Guts style routine published by Generation Iron in 2024. The weekdays are our choice.|Bygger på et program i Blood and Guts-stil som Generation Iron publiserte i 2024. Ukedagene har vi valgt.
Based on a typical week as described by Fitness Volt, shortened here. He changed his training over time.|Bygger på en typisk uke slik Fitness Volt beskriver den, forkortet her. Han endret treningen over tid.
Based on a week described by Sportskeeda, shortened here. It is one version of his training, which changes through the season.|Bygger på en uke Sportskeeda beskriver, forkortet her. Det er én versjon av treningen hans, som endres gjennom sesongen.
Search exercises|Søk i øvelser
8 characters or more.|Minst 8 tegn.
Easy run|Rolig løpetur
Push day|Pressdag
Seat height 4, slow on the way down|Setehøyde 4, rolig ned
Legs with Priya|Beindag med Priya
Minimize exercise|Minimer øvelsen
Show exercise|Vis øvelsen
Remove exercise|Fjern øvelsen
km/h|km/t
mph|mph
Speed|Fart
That link has expired or has already been used. Send a new one.|Lenken er utløpt eller allerede brukt. Send en ny.
Add interval|Legg til intervall
How to do it|Slik gjør du
kg and km|kg og km
lb and miles|lb og engelske mil
15 seconds less|15 sekunder mindre
15 seconds more|15 sekunder mer
Custom bar weight|Vekt på egen stang
Rest time left|Pause igjen
Main|Hovedmeny
miles|mil (engelske)
Rest (s)|Pause (s)
Enter the minutes for every interval.|Skriv inn minutter for hvert intervall.
40 intervals is the limit.|Grensen er 40 intervaller.
Add weight|Legg på vekt
Take weight off|Ta av vekt
Hide the timer|Skjul tidtakeren
Show the timer|Vis tidtakeren
One set less|Ett sett mindre
One set more|Ett sett mer
Workout name and date|Navn og dato på økta
heaviest|tyngst
estimated one-rep max|anslått maks på én rep
most in one workout|mest på én økt
longest hold|lengste hold
most reps|flest reps
most added weight|mest ekstra vekt
furthest|lengst
longest|lengste
time logged|gang logget
times logged|ganger logget
chest|bryst
back|rygg
shoulders|skuldre
legs|bein
arms|armer
Sun|søn
Mon|man
Tue|tir
Wed|ons
Thu|tor
Fri|fre
Sat|lør
Chest|Bryst
Back|Rygg
Shoulders|Skuldre
Arms|Armer
Legs|Bein
Glutes|Rumpe
Core|Mage
Full body|Hele kroppen
Cardio|Kondisjon
Classes and sport|Timer og sport
barbell|stang
dumbbell|manualer
cable|kabel
machine|maskin
bodyweight|kroppsvekt
your exercise|din øvelse
Upper and lower|Overkropp og underkropp
Push, pull, legs|Press, trekk, bein
Dumbbells only|Bare manualer
No equipment|Uten utstyr
David Laid push, pull, legs|David Laid: press, trekk, bein
Arnold six-day split|Arnold: seks dager
New to lifting|Ny med vekter
Some experience|Litt erfaring
Home or busy gym|Hjemme eller fullt senter
At home|Hjemme
Advanced|Avansert
Very advanced|Veldig avansert
Two workouts, alternated. The simplest way to get strong.|To økter annenhver gang. Den enkleste veien til styrke.
Every muscle twice a week, with a day off in the middle.|Alle muskler to ganger i uka, med fridag midt i.
One focus a day. Run it once a week, or twice if you train six days.|Ett fokus om dagen. Én runde i uka, eller to hvis du trener seks dager.
One pair of dumbbells and a bench.|Et par manualer og en benk.
Your bodyweight and a bit of floor.|Egen kroppsvekt og litt gulvplass.
Six days. Heavy and lighter weeks in one.|Seks dager. Tung og lettere trening i samme uke.
Chest, back and legs, then shoulders and arms, three times a week.|Bryst, rygg og bein, så skuldre og armer, tre ganger i uka.
Based on the split Gymshark has published for him (page dated 2026). It is not a confirmed 2016 routine. His version starts the “1” days and “2” days with a very heavy set of the main lift; leave that out until your form is solid.|Bygger på oppsettet Gymshark har publisert for ham (siden er datert 2026). Det er ikke en bekreftet rutine fra 2016. Hans versjon starter dagene med ett veldig tungt sett i hovedøvelsen; dropp det til teknikken sitter.
Based on the routine in his book The New Encyclopedia of Modern Bodybuilding (1998 edition), as summarised by BarBend. It is not tied to one competition year. This is a huge amount of work: start with fewer sets.|Bygger på rutinen i boka hans The New Encyclopedia of Modern Bodybuilding (1998-utgaven), slik BarBend gjengir den. Den er ikke knyttet til et bestemt konkurranseår. Dette er veldig mye trening: start med færre sett.`;
const DICT = new Map(WORDS.split('\n').map(l => l.split('|')));
const ATTR = { Back: 'Tilbake' }; // as a button label it means "go back", not the muscle

// sentences with something filled in; $1, $2 are translated again on the way
for (const [en, no] of EXN) { DICT.set(en, no); DICT.set(en + ' (time)', no); }
for (const l of `Full body A|Hele kroppen A
Full body B|Hele kroppen B
Upper body|Overkropp
Lower body|Underkropp
Push|Press
Pull|Trekk
Legs|Bein
Dumbbells A|Manualer A
Dumbbells B|Manualer B
Home A|Hjemme A
Home B|Hjemme B
Laid legs 1|Laid bein 1
Laid push 1|Laid press 1
Laid pull 1|Laid trekk 1
Laid legs 2|Laid bein 2
Laid push 2|Laid press 2
Laid pull 2|Laid trekk 2
Arnold chest, back, legs|Arnold bryst, rygg, bein
Arnold shoulders, arms|Arnold skuldre, armer`.split('\n')) { const [en, no] = l.split('|'); if (!DICT.has(en)) DICT.set(en, no); }
const RULES = [
  [/^, (.+) per (km|mile)$/, ', $1 per $2'],
  [/^(.+), (\d+) days$/, '$1, $2 dager'],
  [/^(.+?) (\d+x\d+.*)$/, '$1 $2'],
  [/^(.+) \(rest (\d+) to (\d+) s\)$/, '$1 (pause $2 til $3 s)'], [/^(.+) \(rest (\d+) s\)$/, '$1 (pause $2 s)'], [/^(Minutes|Speed|Distance|Rest), interval (\d+)$/, '$1, intervall $2'],
  [/^Search (\d+) exercises$/, 'Søk i $1 øvelser'], [/^(.+) over time, best (.+)$/, '$1 over tid, beste $2'], [/^did (.+)$/, 'gjorde $1'], [/^Set (\d+)$/, 'Sett $1'],
  [/^Interval (\d+)$/, 'Intervall $1'], [/^Remove interval (\d+)$/, 'Fjern intervall $1'], [/^fastest pace per (.+)$/, 'raskeste tempo per $1'], [/^Set (\d+) done$/, 'Sett $1 ferdig'], [/^(\d+) lines? not used$/, '$1 linjer ikke brukt'],
  [/^Lighter than your (.+) bar$/, 'Lettere enn stanga på $1'], [/^Each side: (.+), (.+) short$/, 'Hver side: $1, mangler $2'], [/^Each side: (.+)$/, 'Hver side: $1'], [/^Empty bar, (.+) short$/, 'Tom stang, mangler $1'],
  [/^Next up: (.+), tomorrow\.$/, 'Neste: $1, i morgen.'], [/^Next up: (.+), on (.+)\.$/, 'Neste: $1, på $2.'],
  [/^In progress, (.+) done$/, 'I gang, $1 ferdig'], [/^(.+), about (\d+) minutes$/, '$1, ca. $2 minutter'],
  [/^(\d+) of (\d+) planned done$/, '$1 av $2 planlagte gjort'], [/^(\d+) of (\d+) this week$/, '$1 av $2 denne uka'], [/^(\d+) of (\d+) this week\.$/, '$1 av $2 denne uka.'],
  [/^(.+) in a row at your goal\.$/, '$1 på rad med nådd mål.'], [/^(.+), (.+) lifted$/, '$1, $2 løftet'],
  [/^“(.+)” is still running\. Finish it first, or throw it away and start this one\.$/, '«$1» er fortsatt i gang. Fullfør den først, eller kast den og start denne.'],
  [/^Last time (.+), aim for (\d+) seconds$/, 'Sist $1, sikt på $2 sekunder'], [/^Last time (.+), aim for (\d+) reps$/, 'Sist $1, sikt på $2 reps'], [/^Last time (.+)$/, 'Sist $1'],
  [/^First time logging this, aim for (\d+) (seconds|reps)$/, 'Første gang, sikt på $1 $2'],
  [/^Options for (.+)$/, 'Valg for $1'], [/^Distance \((.+)\)$/, 'Distanse ($1)'],
  [/^You hit every rep last time\. Go up to (.+)\?$/, 'Du klarte alle reps sist. Gå opp til $1?'], [/^Use last time: (.+)$/, 'Bruk forrige: $1'], [/^Use (.+)$/, 'Bruk $1'],
  [/^Nothing from last time$/, 'Ingenting fra sist'], [/^(Weight|Seconds|Reps), set (\d+)$/, '$1, sett $2'], [/^Set (\d+) options(, warm-up)?$/, 'Valg for sett $1'],
  [/^Check the distance\. The limit is (.+)\.$/, 'Sjekk distansen. Grensen er $1.'], [/^Check the weight\. The limit is (.+)\.$/, 'Sjekk vekten. Grensen er $1.'],
  [/^That’s more than (.+)\. Check the number\.$/, 'Det er mer enn $1. Sjekk tallet.'], [/^(.+) is a big jump\. Your best is (.+)\.$/, '$1 er et stort hopp. Beste er $2.'], [/^That works out at (.+) an hour\.$/, 'Det blir $1 i timen.'],
  [/^(.+) not ticked$/, '$1 er ikke huket av'], [/^You typed numbers but didn’t mark (.+) as done\.$/, 'Du har skrevet tall, men ikke huket av $1.'], [/^Tick (.+) and carry on$/, 'Huk av $1 og fortsett'],
  [/^(.+) done\. The (.+) you didn’t tick won’t be saved\.?$/, '$1 ferdig. $2 du ikke huket av blir ikke lagret.'], [/^(.+) done\.$/, '$1 ferdig.'],
  [/^That’s (.+) this week\. Goal hit\.$/, 'Det er $1 denne uka. Målet er nådd.'], [/^Update “(.+)” to match$/, 'Oppdater «$1» til det samme'],
  [/^Add “(.+)”$/, 'Legg til «$1»'], [/^Nothing called “(.+)”\.$/, 'Fant ikke «$1».'], [/^and (\d+) more$/, 'og $1 til'], [/^(.+) and (\d+) more$/, '$1 og $2 til'],
  [/^(.+), (\d+) days a week$/, '$1, $2 dager i uka'], [/^Navy weeks hit your goal of (.+)\. Dates are Mondays\.$/, 'Marineblå uker nådde målet på $1. Datoene er mandager.'],
  [/^Nothing for (.+) in that time\.$/, 'Ingenting for $1 i den perioden.'], [/^Weights in (.+)\.$/, 'Vekt i $1.'], [/^Your best ever\. Weights in (.+)\.$/, 'Din beste noensinne. Vekt i $1.'],
  [/^Shared with (.+)\. You can all change it\.$/, 'Delt med $1. Alle kan endre.'], [/^Next: (.+)$/, 'Neste: $1'], [/^(.+) did (.+)$/, '$1 gjorde $2'],
  [/^With an account, this shows the workouts (.+) shares with you and lets you share yours\.$/, 'Med en konto ser du øktene $1 deler med deg, og kan dele dine.'],
  [/^Share my history with (.+)$/, 'Del historikken min med $1'], [/^(.+) hasn’t shared any workouts with you\.$/, '$1 har ikke delt noen økter med deg.'],
  [/^Delete all your workouts\?$/, 'Slette alle øktene?'], [/^Barbell \((.+)\)$/, 'Stang ($1)'], [/^Custom bar \((.+)\)$/, 'Egen stang ($1)'], [/^Weight \((.+)\)$/, 'Vekt ($1)'],
  [/^(.+), from your plan$/, '$1, fra planen din'], [/^(.+), (.+)\. Your charts and bests will update\.$/, '$1, $2. Grafer og rekorder oppdateres.'],
  [/^Delete (.+)\?$/, 'Slette $1?'], [/^Delete (.+)$/, 'Slett $1'], [/^Remove (.+)\?$/, 'Fjerne $1?'], [/^Remove (.+)$/, 'Fjern $1'], [/^Block (.+)\?$/, 'Blokkere $1?'], [/^Report (.+)$/, 'Rapporter $1'],
  [/^Goes on (.+)\. You can change the days\.( It replaces your current weekly schedule, but keeps your routines\.)?$/, (m, d, r) => `Legges på ${d.split(/, | and /).map(x => T(x)).join(', ')}. Du kan endre dagene.` + (r ? ' Den erstatter ukeplanen, men beholder rutinene.' : '')],
  [/^(\d+) workouts planned$/, '$1 økter planlagt'], [/^It adds (.+) to your history\. Nothing you have now is removed\.$/, 'Den legger $1 til i historikken. Ingenting fjernes.'],
  [/^All (\d+) go, and your records with them\. Routines and settings stay\. It can’t be undone\.$/, 'Alle $1 slettes, og rekordene med dem. Rutiner og innstillinger blir. Kan ikke angres.'],
  [/^You logged (.+) on this phone before signing in\. Add them to your account\?$/, 'Du logget $1 på denne mobilen før du logget inn. Legge dem til kontoen?'],
  [/^Saved on this phone\. (.+)$/, 'Lagret på mobilen. $1'], [/^(.+) lines? not used$/, '$1 ikke brukt'], [/^(\d+) routines saved$/, '$1 rutiner lagret'],
  [/^(.+), with (.+)$/, '$1, med $2'], [/^(.+), trained$/, '$1, trent'], [/^(.+), (.+) planned$/, '$1, $2 planlagt'], [/^(.+), no workout$/, '$1, ingen økt'],
  [/^(.+) min, effort (.+)$/, '$1 min, innsats $2'], [/^(.+) in (.+) min(.*)$/, '$1 på $2 min$3'], [/^(\d+) reps$/, '$1 reps']
];
function T(s) {
  if (!NB) return s;
  const [, a, core, z] = String(s).match(/^(\s*)([\s\S]*?)(\s*)$/); if (!core) return s;
  let out = DICT.get(core);
  if (out == null) for (const [re, to] of RULES) {
    const m = core.match(re); if (!m) continue;
    out = typeof to === 'function' ? to(...m) : to.replace(/\$(\d)/g, (_, i) => T(m[i] ?? '')); break;
  }
  if (out == null) for (const sep of [', ', '. ']) { // "Chest, barbell": translate the parts we know
    if (!core.includes(sep)) continue; const parts = core.split(sep), done = parts.map(p => DICT.get(p) ?? p);
    if (done.some((p, i) => p !== parts[i])) { out = done.join(sep); break; }
  }
  return a + (out ?? core) + z;
}
function translate(root) {
  if (!NB || !root) return;
  const one = n => {
    if (n.nodeType === 3) { const p = n.parentElement; if (!p || p.closest('[translate="no"],script,style,textarea')) return; const v = T(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; return; }
    if (n.nodeType !== 1) return;
    for (const k of ['placeholder', 'aria-label']) { const old = n.getAttribute(k); if (old) { const v = ATTR[old] ?? T(old); if (v !== old) n.setAttribute(k, v); } }
  };
  one(root); const w = document.createTreeWalker(root, 5); while (w.nextNode()) one(w.currentNode);
}
if (NB) {
  document.documentElement.lang = LANG; if (LANG === 'he') document.documentElement.dir = 'rtl';
  new MutationObserver(list => { for (const m of list) if (m.type === 'childList') m.addedNodes.forEach(translate); else translate(m.target); })
    .observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'aria-label'] });
}
