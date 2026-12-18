import { parseWords } from './parse'

/**
 * MEDIUM WORDS — 5 to 7 characters.
 */
const RAW_MEDIUM_WORDS = `
about above abuse actor acute adapt admit adopt adult after again agent agree ahead alarm album alert alien align alike alive allow alone along alter among ample angel anger angle angry ankle apart apple apply arena argue arise armor army aroma array arrow aside asset atlas audio audit avoid awake award aware
badge basic basil batch beach beard beast begin being belly below bench berry birth black blade blame blank blast blaze bleak blend bless blind block bloom blown bluff blunt blush board boast bonus boost booth bound brace brain brake brand brass brave bread break breed brick bride brief bring brisk broad broke brook broom brown brush build built bunch burst
cabin cable cache camel canal candy canoe cargo carry carve catch cause cease cedar chain chair chalk charm chart chase cheap check cheek cheer chess chest chief child chill chime choir chord chose chunk cider cigar civic civil claim clamp clash clasp class clean clear clerk click cliff climb cling cloak clock clone close cloth cloud clown clover coach coast cobra cocoa colon color comet comic coral couch cough could count court cover crack craft crane crash crate crawl crazy cream creek creep crest crime crisp cross crowd crown crude cruel crumb crush crust curve cycle
daily dairy dance dated dealt debit debug debut decay decor delay delta dense depth derby devil diary digit diner dirty ditch diver dizzy dodge donor doubt dough dozen draft drain drama drank drawn dread dream dress dried drift drill drink drive drone drove drown druid dryer dwarf dwell
eager eagle early earth easel eight elbow elder elect elite email ember empty enemy enjoy enter entry equal error essay event every exact exile exist extra
fable facet fairy faith false fancy fatal fault favor feast fence ferry fetch fever fiber field fiery fifth fifty fight final finch first flame flash fleet flesh flick fling float flock flood floor flour fluid flush flute focal focus foggy force forge forth forty forum found frame fraud fresh fried frost fruit fudge fully funny
gauge ghost giant given giver glass gleam glide globe glory glove going grace grade grain grand grant grape graph grasp grass grave great greed green greet grief grill grind gripe groan groom gross group grove grown guard guess guest guide guild guilt
habit hairy handy happy hardy harsh haste hatch haunt haven heart heavy hedge hefty hello hence hobby honey honor horse hotel hound house hover human humid humor hurry
ideal image imply index inner input intro irony issue ivory
jelly jewel joint jolly judge juice jumbo
knack kneel knife knock known koala
label labor lance large laser later laugh layer learn lease least leave ledge legal lemon level lever light lilac limit linen liner local lodge logic loose loser lower loyal lucky lunar lunch lyric
macro madam magic magma major maker mango manor maple march marsh match maybe mayor meant medal media melon mercy merge merit metal meter midst might mimic minor minus mirth mixed model moist money month moral motto mound mount mouse mouth movie mower muddy mural music
nasal nasty naval nerve never newly night noble noise north notch noted novel nurse nylon
oasis occur ocean offer often olive onion opera orbit order organ other otter ought ounce outer owner oxide ozone
paint panel panic paper party pasta paste patch patio pause peace peach pearl pedal penny perch peril petal phase phone photo piano piece pilot pinch pitch pivot pixel pizza place plaid plain plane plank plant plate plaza plead pleat pluck plumb plume plush point polar porch pouch pound power press price pride prime print prior prism prize probe prone proof proud prove prune pulse punch pupil puppy purse
query quest queue quick quiet quill quilt quirk quite quota quote
radar radio raise rally ranch range rapid ratio raven reach react ready realm rebel refer reign relax relay renew repay reply rider ridge rifle right rigid rinse ripen risen risky rival river roast robin robot rocky roman rough round route royal rugby ruler rumor rural rusty
saber salad salon salsa salty sandy sauce scale scarf scene scent scoop scope score scout scrap screw scrub sedan seize sense serum serve seven shade shaft shake shall shape share shark sharp shave sheep sheet shelf shell shift shine shiny shirt shock shore short shout shown shrub sight sigma silly since siren sixth sixty skate skill skirt skull slate sleek sleep slice slide slime slope small smart smash smile smoke snack snake sneak snout solar solid solve sonic sorry sound south space spade spare spark speak spear speed spell spend spent spice spike spill spine spite splat split spoil spoke spoon sport spray squad squat squid stack staff stage stain stair stake stale stalk stall stamp stand stare start state steam steel steep steer stern stick stiff still sting stock stone stood stool stoop store storm story stove strap straw stray strip stuck study stuff stump style sugar suite sunny super surge sushi swamp swarm swear sweat sweep sweet swell swept swift swing swirl sword syrup
table taken tally tango taste teach tempo tense tenth thank theft their theme there these thick thief thigh thing think third thorn those three threw throw thumb tidal tiger tight timer title toast today token tonic tooth topic torch total touch tough towel tower toxic trace track trade trail train trait tramp trash treat trend trial tribe trick tried trike trill troop trout truce truck truly trunk trust truth tulip tumor tuner turbo tutor twice twist tying
ultra uncle under union unite unity until upper upset urban usage usher usual utter
vague valid value valve vapor vault vegan venom venue verse video vigil vigor villa vinyl viola viper viral virus visit vital vivid vocal vodka voice voter
wagon waist waltz waste watch water weary weave wedge weigh weird whale wheat wheel where which while whirl whisk white whole widen width windy witch woman women world worry worse worst worth would wound woven wrist write wrong
yacht yeast yield young youth
zebra zesty
`

export const MEDIUM_WORDS: string[] = parseWords(RAW_MEDIUM_WORDS, 5, 7)
