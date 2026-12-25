// Sketchy scene deck, NEW (beta). Built to the deck rules in the Games project
// doc "claude/sketchy-deck-rules.md". Each slot holds three options that share an
// outline when drawn crudely; each option has one modest, deniable clue; and
// within a slot every option has a giveaway of about the same strength.
// Working for each scene is in the comment above it: outline | clues | worry.
window.SKETCHY_DECK_NEW = [
  // figure in a hat | pitchfork, pole + straw tufts, watering can | flower bed vs veg patch: flowers vs rows
  [["@", "A farmer", "A scarecrow", "A gardener"], " standing in ", ["a field", "a vegetable patch", "a flower bed"]],
  // big hunched figure, limbs out | fur, dumbbells, club / notes, belt, motion lines | none
  [["@", "A gorilla", "A bodybuilder", "A caveman"], " ", ["dancing", "doing karate", "doing star jumps"]],
  // four legs and a tail / a tapered tub | ears, whiskers, bushy tail / weave, handle, soil | dog vs fox may be close
  [["A dog", "A cat", "A fox"], " asleep in ", ["a basket", "a bucket", "a flowerpot"]],
  // upright scaly beast / tiered shape | spikes, frill, long snout / sand, flags, icing | tiers may differ in outline
  [["A dinosaur", "A giant lizard", "A crocodile on two legs"], " stomping on ", ["a sandcastle", "a castle", "a wedding cake"]],
  // two stick figures facing, with hats | three different hats / notes, angry lines, hand to mouth | notes are strong
  [["Two chefs", "Two pirates", "Two cowboys"], " ", ["arguing", "singing a duet", "gossiping"]],
  // figure holding a tangle of lines | fork, needles, bulbs | bulbs strongest
  [["@", "A grandma", "A toddler", "A cowboy"], " ", ["eating spaghetti", "knitting", "untangling fairy lights"]],
  // tall pointed cylinder / a mound | beams, flames, sharpened tip / water, grass, sand ripples | none
  [["A lighthouse", "A rocket", "A giant pencil"], " on top of ", ["an island", "a hill", "a sand dune"]],
  // figure in a rowing boat / a bird on water | hat, hat, rod / bill, curved neck, long neck | duck vs goose close
  [["@", "A pirate", "A sailor", "A fisherman"], " rowing past ", ["a duck", "a swan", "a goose"]],
  // figure holding a circle on a stick | swirl, dimples, glint / deerstalker, cane, small size | none
  [["@", "A kid", "A detective", "A grandpa"], " holding ", ["a lollipop", "a ping-pong bat", "a magnifying glass"]],
  // figure on a tall-backed seat | crown, wig, pointy hat / ornaments, cistern, cushions | none
  [["@", "A king", "A judge", "A wizard"], " sitting on ", ["a throne", "a toilet", "a big armchair"]],
  // long bumpy green shape | spikes, bumps, legs and face | caterpillar's legs are strong
  [["A cactus", "A cucumber", "A caterpillar"], " wearing a tiny top hat"],
  // wrapped figure / a triangle | wrappings, loose paper, sling / bricks, door flap, crossed poles | none
  [["@", "A mummy", "A man wrapped in toilet paper", "A patient covered in bandages"], " walking out of ", ["a pyramid", "a tent", "a tipi"]],
  // circle with a face / a house shape | rays, hands and numbers, slices / door, big X doors, cross | all strong but balanced
  [["A smiling sun", "A smiling clock", "A smiling pizza"], " above ", ["a house", "a barn", "a church"]],
  // blob with legs / footwear | eight legs, tentacles, claws / wheels, boots, heels | balanced
  [["A spider", "An octopus", "A crab"], " wearing ", ["roller skates", "wellies", "high heels"]],
  // figure on a broomstick | witch hat, beard, apron | witch vs wizard both pointy hats
  [["@", "A witch", "A wizard", "A cleaner"], " riding a broomstick over ", ["a house", "a barn", "a church"]],
  // dome on legs | spiral shell, hex pattern, spikes | none
  [["A snail", "A tortoise", "A hedgehog"], " crossing the finish line"],
  // figure kicking a round thing | small, cane, plain / pentagons, stripes, ridges and stalk | none
  [["@", "A footballer", "A toddler", "A grandpa"], " kicking ", ["a football", "a beach ball", "a pumpkin"]],
  // figure on a board or skis, sloping ground | board, two skis and poles / snow, sand dots, grass | none
  [["@", "A surfer", "A skier", "A snowboarder"], " sliding down ", ["a snowy hill", "a sand dune", "a grassy hill"]],
  // figure running / a bird | veil, tutu, crown / bill, curved neck, long neck | duck vs goose close
  [["@", "A bride", "A ballerina", "A princess"], " running away from ", ["a duck", "a swan", "a goose"]],
  // dome on a stalk | hook handle, spots, tentacles | tentacles strongest
  [["An umbrella", "A mushroom", "A jellyfish"], " in the rain"],
  // figure pulling an animal from a tub | red nose, balls, wand / ears, beak, cheeks / brim, handle, rim | none
  [["@", "A clown", "A juggler", "A magician"], " pulling a ", ["rabbit", "pigeon", "hamster"], " out of ", ["a top hat", "a bucket", "a flowerpot"]],
  // fluffy blob / ground line | legs and face, leaves and stalk, raindrops / grass, waves, cactus | none
  [["A cloud", "A sheep", "A cauliflower"], " floating over ", ["a field", "a beach", "a desert"]],
  // figure examining a beast | stethoscope, mouth mirror, goggles / snout, frill, wings | dragon's wings strong
  [["@", "A doctor", "A dentist", "A scientist"], " examining ", ["a crocodile", "a giant lizard", "a dragon"]],
  // figure on a four-legged animal | cowboy hat, helmet, jockey cap / mane, fluffy neck, horns and beard | none
  [["@", "A cowboy", "A knight", "A jockey"], " riding ", ["a horse", "a llama", "a goat"]],
  // long wiggly line | forked tongue, segments, nozzle | none
  [["A snake", "A worm", "A garden hose"], " wearing a bow tie"],
  // suited figure, round helmet / ground line | flag, bubbles and flippers, bees / craters, seaweed, grass | none
  [["@", "An astronaut", "A deep-sea diver", "A beekeeper"], " walking across ", ["the moon", "the seabed", "a field"]],
  // two figures in a clinch | canes, small size, hats / arms out, tangled limbs | none
  [["Two grandparents", "Two toddlers", "Two pirates"], " ", ["hugging", "waltzing", "wrestling"]],
  // figure up a ladder | brush and easel, squeegee and bucket, spray can | none
  [["@", "A painter", "A window cleaner", "A graffiti artist"], " up a ladder"],
  // round bird / horizontal line | ear tufts and big eyes, white belly, hooked beak / leaves, posts, pegs | none
  [["An owl", "A penguin", "A parrot"], " sitting on ", ["a branch", "a fence", "a washing line"]],
  // long box with windows / heads at windows | wheels, track, pole and wire / ears, bills, beaks | none
  [["A bus", "A train", "A tram"], " full of ", ["cats", "ducks", "penguins"]],
  // head poking out of a tub on wheels | bonnet, beard, floppy ears / hood, mesh, single wheel | none
  [["A baby", "A grandpa", "A puppy"], " riding in ", ["a pram", "a shopping trolley", "a wheelbarrow"]],
  // teardrop shape | basket, screw base and filament, stalk and leaf | basket strongest
  [["A hot-air balloon", "A lightbulb", "A pear"], " floating above a town"],
  // tapered cylinder | leaves, sharpened tip, flames | none
  [["A carrot", "A pencil", "A rocket"], " as a snowman's nose"],
  // long stick with a head | bristles, strings, teeth | none
  [["A broom", "A mop", "A rake"], " leaning against ", ["a house", "a barn", "a shed"]],
  // round fruit | stalk and leaf, green crown, crease | none
  [["An apple", "A tomato", "A peach"], " with a bite taken out of it"],
  // figure peeking from behind a pole | dark glasses, deerstalker, camera / lamp, meter head, sign | none
  [["@", "A spy", "A detective", "A tourist"], " peeking out from behind ", ["a lamppost", "a parking meter", "a signpost"]],
  // ghost shape / building | face, feet poking out / turrets, spire and cross, beams | the one costume pair
  [["A ghost", "A kid in a bedsheet"], " haunting ", ["a castle", "a church", "a lighthouse"]],
];
