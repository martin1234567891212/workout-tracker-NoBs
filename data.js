// Exercise library and ready-made programmes.
// Each line: name | equipment. Groups are keyed by main muscle.
// Kinds: lift (weight x reps), body (reps, optional added weight), cardio (distance + time), class (minutes + effort).
// A name ending in " (time)" is a timed hold: its "reps" are seconds.
const LIB_TEXT = {
  Chest: `Bench press|barbell
Incline bench press|barbell
Decline bench press|barbell
Close-grip bench press|barbell
Dumbbell bench press|dumbbell
Incline dumbbell press|dumbbell
Dumbbell fly|dumbbell
Incline dumbbell fly|dumbbell
Cable fly|cable
Low-to-high cable fly|cable
Chest press machine|machine
Incline chest press machine|machine
Pec deck|machine
Smith machine bench press|machine
Push-up|bodyweight
Incline push-up|bodyweight
Decline push-up|bodyweight
Diamond push-up|bodyweight
Dip|bodyweight`,
  Back: `Deadlift|barbell
Barbell row|barbell
Pendlay row|barbell
Rack pull|barbell
T-bar row|barbell
Yates row|barbell
Dumbbell pullover|dumbbell
Dumbbell row|dumbbell
Chest-supported dumbbell row|dumbbell
Lat pulldown|cable
Close-grip lat pulldown|cable
Straight-arm pulldown|cable
Seated cable row|cable
Single-arm cable row|cable
Row machine|machine
High row machine|machine
Assisted pull-up machine|machine
Back extension|bodyweight
Pull-up|bodyweight
Chin-up|bodyweight
Inverted row|bodyweight
Barbell shrug|barbell
Dumbbell shrug|dumbbell`,
  Shoulders: `Overhead press|barbell
Push press|barbell
Upright row|barbell
Behind-the-neck press|barbell
Seated dumbbell press|dumbbell
Arnold press|dumbbell
Lateral raise|dumbbell
Front raise|dumbbell
Rear delt fly|dumbbell
Cable lateral raise|cable
Face pull|cable
Shoulder press machine|machine
Lateral raise machine|machine
Reverse pec deck|machine
Smith machine shoulder press|machine
Landmine press|barbell
Pike push-up|bodyweight
Handstand push-up|bodyweight
Handstand hold (time)|bodyweight`,
  Arms: `Biceps curl|dumbbell
Barbell curl|barbell
EZ-bar curl|barbell
Hammer curl|dumbbell
Incline dumbbell curl|dumbbell
Concentration curl|dumbbell
Preacher curl|barbell
Preacher curl machine|machine
Cable curl|cable
Rope hammer curl|cable
Triceps pushdown|cable
Rope pushdown|cable
Overhead cable extension|cable
Overhead dumbbell extension|dumbbell
Skull crusher|barbell
Triceps kickback|dumbbell
Triceps extension machine|machine
Bench dip|bodyweight
Wrist curl|dumbbell
Reverse curl|barbell
Reverse wrist curl|dumbbell`,
  Legs: `Squat|barbell
Front squat|barbell
Box squat|barbell
Goblet squat|dumbbell
Hack squat|machine
Smith machine squat|machine
Leg press|machine
Leg extension|machine
Bulgarian split squat|dumbbell
Dumbbell lunge|dumbbell
Walking lunge|dumbbell
Reverse lunge|dumbbell
Step-up|dumbbell
Romanian deadlift|barbell
Dumbbell Romanian deadlift|dumbbell
Stiff-leg deadlift|barbell
Sumo deadlift|barbell
Trap bar deadlift|barbell
Good morning|barbell
Lying leg curl|machine
Seated leg curl|machine
Standing calf raise|machine
Seated calf raise|machine
Leg press calf raise|machine
Hip adduction machine|machine
Bodyweight squat|bodyweight
Lunge|bodyweight
Jump squat|bodyweight
Pistol squat|bodyweight
Nordic curl|bodyweight
Glute-ham raise|bodyweight
Standing leg curl|machine
Donkey calf raise|machine
Calf raise|bodyweight
Wall sit (time)|bodyweight`,
  Glutes: `Hip thrust|barbell
Smith machine hip thrust|machine
Hip thrust machine|machine
Cable pull-through|cable
Cable kickback|cable
Glute kickback machine|machine
Hip abduction machine|machine
Kettlebell swing|kettlebell
Glute bridge|bodyweight
Single-leg glute bridge|bodyweight`,
  Core: `Sit-up|bodyweight
Crunch|bodyweight
Bicycle crunch|bodyweight
Leg raise|bodyweight
Reverse crunch|bodyweight
Hanging leg raise|bodyweight
Hanging knee raise|bodyweight
Russian twist|bodyweight
Mountain climber|bodyweight
Dead bug|bodyweight
Bird dog|bodyweight
Ab wheel rollout|bodyweight
Plank (time)|bodyweight
Side plank (time)|bodyweight
Hollow hold (time)|bodyweight
L-sit (time)|bodyweight
Cable crunch|cable
Pallof press|cable
Woodchopper|cable
Ab crunch machine|machine`,
  'Full body': `Power clean|barbell
Clean and jerk|barbell
Snatch|barbell
Thruster|barbell
Kettlebell clean and press|kettlebell
Kettlebell snatch|kettlebell
Turkish get-up|kettlebell
Farmer's carry|dumbbell
Burpee|bodyweight
Jumping jack|bodyweight
Dead hang (time)|bodyweight`,
  Cardio: `Running|cardio
Treadmill|cardio
Walking|cardio
Incline walk|cardio
Hiking|cardio
Cycling|cardio
Exercise bike|cardio
Rowing|cardio
Ski machine|cardio
Cross trainer|cardio
Swimming|cardio
Stair climber|class
Skipping rope|class`,
  'Classes and sport': `Football|class
Yoga|class
Pilates|class
Spinning|class
HIIT class|class
Circuit training|class
Boxing|class
Martial arts|class
Dance class|class
Climbing|class
Basketball|class
Tennis|class
Padel|class
Badminton|class
Rugby|class
Skiing|class
Stretching|class`
};
const LIB = [];
for (const [muscle, text] of Object.entries(LIB_TEXT))
  for (const line of text.split('\n')) {
    const [n, equip] = line.split('|');
    const t = equip === 'cardio' ? 'cardio' : equip === 'class' ? 'class' : equip === 'bodyweight' ? 'body' : 'lift';
    LIB.push({ n, equip, muscle, t });
  }
const MUSCLES = Object.keys(LIB_TEXT);

// Programmes: each routine is [name, [[exercise, sets, reps], ...]]
const PROGRAMMES = [
  { id: 'full', name: 'Full body', days: 3, level: 'New to lifting', blurb: 'Two workouts, alternated. The simplest way to get strong.', plan: [1, 3, 5], cycle: [0, 1, 0], routines: [
    ['Full body A', [['Squat', 3, 5], ['Bench press', 3, 5], ['Barbell row', 3, 8], ['Plank (time)', 3, 40]]],
    ['Full body B', [['Deadlift', 2, 5], ['Overhead press', 3, 5], ['Lat pulldown', 3, 10], ['Dumbbell lunge', 3, 10]]] ] },
  { id: 'ul', name: 'Upper and lower', days: 4, level: 'Some experience', blurb: 'Every muscle twice a week, with a day off in the middle.', plan: [1, 2, 4, 5], cycle: [0, 1, 0, 1], routines: [
    ['Upper body', [['Bench press', 4, 6], ['Barbell row', 4, 8], ['Seated dumbbell press', 3, 10], ['Lat pulldown', 3, 10], ['Biceps curl', 3, 12], ['Triceps pushdown', 3, 12]]],
    ['Lower body', [['Squat', 4, 6], ['Romanian deadlift', 3, 8], ['Leg press', 3, 12], ['Lying leg curl', 3, 12], ['Standing calf raise', 4, 12]]] ] },
  { id: 'ppl', name: 'Push, pull, legs', days: 3, level: 'Some experience', blurb: 'One focus a day. Run it once a week, or twice if you train six days.', plan: [1, 3, 5], cycle: [0, 1, 2], routines: [
    ['Push', [['Bench press', 4, 6], ['Seated dumbbell press', 3, 10], ['Incline dumbbell press', 3, 10], ['Lateral raise', 3, 15], ['Triceps pushdown', 3, 12]]],
    ['Pull', [['Deadlift', 3, 5], ['Lat pulldown', 3, 10], ['Seated cable row', 3, 10], ['Face pull', 3, 15], ['Hammer curl', 3, 12]]],
    ['Legs', [['Squat', 4, 6], ['Romanian deadlift', 3, 8], ['Leg press', 3, 12], ['Lying leg curl', 3, 12], ['Standing calf raise', 4, 12]]] ] },
  { id: 'db', name: 'Dumbbells only', days: 3, level: 'Home or busy gym', blurb: 'One pair of dumbbells and a bench.', plan: [1, 3, 5], cycle: [0, 1, 0], routines: [
    ['Dumbbells A', [['Goblet squat', 3, 10], ['Dumbbell bench press', 3, 10], ['Dumbbell row', 3, 10], ['Lateral raise', 3, 15], ['Biceps curl', 3, 12]]],
    ['Dumbbells B', [['Dumbbell Romanian deadlift', 3, 10], ['Seated dumbbell press', 3, 10], ['Bulgarian split squat', 3, 8], ['Chest-supported dumbbell row', 3, 10], ['Overhead dumbbell extension', 3, 12]]] ] },
  { id: 'home', name: 'No equipment', days: 3, level: 'At home', blurb: 'Your bodyweight and a bit of floor.', plan: [1, 3, 5], cycle: [0, 1, 0], routines: [
    ['Home A', [['Push-up', 3, 10], ['Bodyweight squat', 3, 20], ['Glute bridge', 3, 15], ['Plank (time)', 3, 40]]],
    ['Home B', [['Lunge', 3, 12], ['Incline push-up', 3, 12], ['Mountain climber', 3, 30], ['Side plank (time)', 3, 30]]] ] },
  { id: 'laid', name: 'David Laid push, pull, legs', days: 6, level: 'Advanced', blurb: 'Six days. Heavy and lighter weeks in one.', note: 'Based on the split Gymshark has published for him (page dated 2026). It is not a confirmed 2016 routine. His version starts the “1” days and “2” days with a very heavy set of the main lift; leave that out until your form is solid.', plan: [1, 2, 3, 4, 5, 6], cycle: [0, 1, 2, 3, 4, 5], routines: [
    ['Laid legs 1', [['Squat', 4, 12], ['Romanian deadlift', 3, 10], ['Walking lunge', 3, 10], ['Glute-ham raise', 3, 10]]],
    ['Laid push 1', [['Bench press', 4, 4], ['Push press', 3, 4], ['Dip', 3, 10], ['Dumbbell fly', 3, 10], ['Lateral raise', 3, 10], ['Skull crusher', 3, 10], ['Overhead dumbbell extension', 3, 10]]],
    ['Laid pull 1', [['Deadlift', 4, 6], ['Stiff-leg deadlift', 3, 10], ['Pull-up', 3, 8], ['Yates row', 3, 10], ['Barbell shrug', 3, 10], ['Barbell curl', 3, 10], ['Hammer curl', 3, 10]]],
    ['Laid legs 2', [['Squat', 4, 8], ['Romanian deadlift', 3, 10], ['Walking lunge', 3, 10], ['Glute-ham raise', 3, 10]]],
    ['Laid push 2', [['Overhead press', 4, 12], ['Incline bench press', 3, 12], ['Lateral raise', 3, 10], ['Dip', 3, 10], ['Overhead dumbbell extension', 3, 10], ['Skull crusher', 3, 10]]],
    ['Laid pull 2', [['Deadlift', 4, 2], ['Stiff-leg deadlift', 3, 10], ['Pull-up', 3, 8], ['Yates row', 3, 10], ['Barbell shrug', 3, 10], ['Barbell curl', 3, 10], ['Hammer curl', 3, 10]]] ] },
  { id: 'arnold', name: 'Arnold six-day split', days: 6, level: 'Very advanced', blurb: 'Chest, back and legs, then shoulders and arms, three times a week.', note: 'Based on the routine in his book The New Encyclopedia of Modern Bodybuilding (1998 edition), as summarised by BarBend. It is not tied to one competition year. This is a huge amount of work: start with fewer sets.', plan: [1, 2, 3, 4, 5, 6], cycle: [0, 1, 0, 1, 0, 1], routines: [
    ['Arnold chest, back, legs', [['Bench press', 4, 10], ['Incline bench press', 4, 10], ['Dumbbell fly', 3, 10], ['Dip', 3, 15], ['Dumbbell pullover', 3, 15], ['Chin-up', 4, 10], ['T-bar row', 4, 15], ['Barbell row', 4, 10], ['Squat', 5, 10], ['Front squat', 4, 10], ['Hack squat', 3, 10], ['Lying leg curl', 4, 20], ['Standing leg curl', 4, 10], ['Stiff-leg deadlift', 3, 10], ['Donkey calf raise', 4, 10], ['Standing calf raise', 4, 15], ['Crunch', 3, 25]]],
    ['Arnold shoulders, arms', [['Behind-the-neck press', 5, 15], ['Lateral raise', 4, 8], ['Rear delt fly', 4, 8], ['Dumbbell shrug', 3, 10], ['Barbell curl', 5, 15], ['Incline dumbbell curl', 4, 8], ['Concentration curl', 3, 8], ['Skull crusher', 4, 15], ['Triceps pushdown', 3, 8], ['Overhead dumbbell extension', 3, 10], ['Wrist curl', 4, 10], ['Reverse wrist curl', 3, 10], ['Seated calf raise', 4, 10], ['Reverse crunch', 4, 25]]] ] },
  { id: 'coleman', name: 'Ronnie Coleman six-day split', days: 6, level: 'Very advanced', blurb: 'Every muscle twice a week, heavy and with many sets.', note: 'Based on the split described by SetForSet. The exercises are typical picks, not a record of his own sessions, and the volume here is much lower than his.', plan: [1, 2, 3, 4, 5, 6], routines: [
    ['Coleman back and shoulders 1', [['Deadlift', 4, 8], ['Barbell row', 4, 10], ['Barbell curl', 3, 10], ['Overhead press', 4, 10]]],
    ['Coleman legs 1', [['Squat', 4, 10], ['Leg press', 4, 12], ['Lying leg curl', 3, 12], ['Standing calf raise', 3, 15]]],
    ['Coleman chest and triceps 1', [['Bench press', 4, 10], ['Dumbbell bench press', 3, 10], ['Triceps pushdown', 3, 12]]],
    ['Coleman back and shoulders 2', [['Lat pulldown', 4, 10], ['Pull-up', 3, 8], ['Lateral raise', 4, 12], ['Biceps curl', 3, 12]]],
    ['Coleman legs 2', [['Squat', 4, 10], ['Walking lunge', 3, 12], ['Leg extension', 3, 15], ['Seated leg curl', 3, 12]]],
    ['Coleman chest and triceps 2', [['Incline bench press', 4, 10], ['Dip', 3, 12], ['Standing calf raise', 4, 15], ['Crunch', 3, 20]]] ] },
  { id: 'yates', name: 'Dorian Yates four-day split', days: 4, level: 'Very advanced', blurb: 'One hard session for each part of the body.', note: 'Based on a Blood and Guts style routine published by Generation Iron in 2024. The weekdays are our choice.', plan: [1, 2, 4, 5], routines: [
    ['Yates chest and biceps', [['Bench press', 3, 8], ['Incline bench press', 3, 10], ['Decline bench press', 3, 10], ['Dumbbell fly', 3, 10], ['Barbell curl', 3, 8], ['Hammer curl', 3, 10], ['Concentration curl', 3, 8]]],
    ['Yates back', [['Dumbbell pullover', 4, 8], ['Close-grip lat pulldown', 4, 10], ['Dumbbell row', 4, 12], ['Seated cable row', 4, 10], ['Deadlift', 4, 8]]],
    ['Yates shoulders and triceps', [['Seated dumbbell press', 3, 10], ['Lateral raise', 3, 10], ['Cable lateral raise', 3, 8], ['Triceps pushdown', 3, 10], ['Skull crusher', 3, 10], ['Triceps extension machine', 3, 8]]],
    ['Yates legs', [['Leg extension', 3, 10], ['Leg press', 3, 10], ['Hack squat', 3, 8], ['Smith machine squat', 3, 8], ['Lying leg curl', 3, 10], ['Stiff-leg deadlift', 3, 10], ['Standing calf raise', 3, 12]]] ] },
  { id: 'cutler', name: 'Jay Cutler five-day split', days: 5, level: 'Very advanced', blurb: 'One part of the body a day, with two rest days.', note: 'Based on a typical week as described by Fitness Volt, shortened here. He changed his training over time.', plan: [1, 2, 3, 5, 6], routines: [
    ['Cutler chest', [['Incline bench press', 4, 10], ['Incline dumbbell press', 3, 10], ['Pec deck', 3, 12], ['Dumbbell fly', 3, 12], ['Bench press', 3, 8], ['Cable fly', 3, 12]]],
    ['Cutler back', [['Lat pulldown', 4, 10], ['High row machine', 3, 10], ['Barbell row', 4, 8], ['Seated cable row', 3, 10], ['Back extension', 3, 12]]],
    ['Cutler arms', [['Rope pushdown', 3, 12], ['Close-grip bench press', 3, 10], ['Overhead dumbbell extension', 3, 10], ['Barbell curl', 3, 10], ['Hammer curl', 3, 10], ['Preacher curl machine', 3, 12], ['Reverse curl', 3, 12]]],
    ['Cutler shoulders and calves', [['Seated dumbbell press', 4, 10], ['Lateral raise', 3, 12], ['Cable lateral raise', 3, 12], ['Front raise', 3, 10], ['Reverse pec deck', 3, 12], ['Standing calf raise', 4, 12], ['Seated calf raise', 3, 15]]],
    ['Cutler legs', [['Leg extension', 4, 12], ['Leg press', 4, 12], ['Hack squat', 3, 10], ['Dumbbell lunge', 3, 10], ['Seated leg curl', 3, 12], ['Romanian deadlift', 3, 10]]] ] },
  { id: 'cbum', name: 'Chris Bumstead five-day split', days: 5, level: 'Very advanced', blurb: 'Five days with a lot of sets.', note: 'Based on a week described by Sportskeeda, shortened here. It is one version of his training, which changes through the season.', plan: [1, 2, 3, 4, 5], routines: [
    ['Bumstead back', [['Deadlift', 4, 8], ['Barbell row', 4, 8], ['Lat pulldown', 4, 12], ['Straight-arm pulldown', 4, 12], ['Dumbbell row', 4, 10], ['Back extension', 2, 15]]],
    ['Bumstead chest and biceps', [['Incline dumbbell press', 5, 12], ['Bench press', 4, 8], ['Incline dumbbell fly', 3, 12], ['Cable fly', 3, 12], ['Barbell curl', 3, 12], ['Preacher curl', 3, 10], ['Hammer curl', 3, 10]]],
    ['Bumstead hamstrings and glutes', [['Lying leg curl', 4, 15], ['Romanian deadlift', 4, 15], ['Standing leg curl', 4, 8], ['Glute kickback machine', 3, 12]]],
    ['Bumstead shoulders and triceps', [['Lateral raise', 3, 15], ['Seated dumbbell press', 3, 12], ['Front raise', 3, 12], ['Cable lateral raise', 4, 15], ['Face pull', 3, 12], ['Dip', 4, 12], ['Skull crusher', 4, 12]]],
    ['Bumstead quads and calves', [['Leg extension', 3, 15], ['Squat', 6, 10], ['Leg press', 4, 15], ['Dumbbell lunge', 4, 10], ['Standing calf raise', 4, 10], ['Hip adduction machine', 4, 10]]] ] }
];
