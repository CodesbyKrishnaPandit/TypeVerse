import { parseWords } from './parse'

/**
 * SHORT WORDS — 3 to 4 characters.
 * Add new words by typing them into the raw list below; duplicates and
 * out-of-range entries are filtered out automatically.
 */
const RAW_SHORT_WORDS = `
ace act add age ago aid aim air ale all and ant any ape arc are arm art ash ask ate awe axe
bad bag ban bar bat bay bed bee beg bet bib bid big bin bit bob bog bow box boy bra bud bug bun bus but buy
cab can cap car cat cob cod cog con cop cot cow coy cry cub cue cup cut
dab dad dam day den dew did die dig dim din dip doe dog dot dry dub due dug duo dye
ear eat ebb eel egg ego elf elk elm end era eve ewe eye
fad fan far fat fax fed fee few fig fin fir fit fix flu fly foe fog for fox fry fun fur
gag gal gap gas gel gem get gig gin god got gum gun gut guy gym
had hag ham hat hay hem hen her hew hex hid him hip his hit hob hoe hog hop hot how hub hue hug hum hut
ice icy ilk ill imp ink inn ion ire irk its ivy
jab jam jar jaw jay jet jig job jog jot joy jug jut
keg key kid kin kit
lab lad lag lap law lax lay led leg let lid lie lip lit lob log lot low lug
mad man map mar mat maw may men met mew mid mix mob mod mop mow mud mug mum
nab nag nap net new nib nil nip nod nor not now nub nun nut
oak oar oat odd ode off oft oil old one opt orb ore our out owe owl own
pad pal pan par pat paw pay pea peg pen pep per pet pew pie pig pin pit ply pod pop pot pro pry pub pug pun pup put
rag ram ran rap rat raw ray red ref rev rib rid rig rim rip rob rod roe rot row rub rue rug rum run rut rye
sac sad sag sap sat saw say sea see set sew she shy sin sip sir sit six ski sky sly sob sod son sow soy spa spy sty sub sue sum sun sup
tab tad tag tan tap tar tax tea tee ten the thy tic tie tin tip toe ton too top tot tow toy try tub tug two
urn use van vat vet vex via vie vow
wad wag war was wax way web wed wee wet who why wig win wit woe wok won woo wow wry
yak yam yap yaw yea yen yes yet yew you zap zip zoo
able ache acid acre aged aide ally also alto amid anew arch area army arts atom aunt auto avid away
baby back bail bake bald bale ball balm band bane bang bank bare bark barn base bash bask bass bath bead beak beam bean bear beat beck beef been beer beet bell belt bend bent berg best beta bias bike bile bill bind bird bite blew blob bloc blog blot blow blue blur boar boat body boil bold bolt bond bone bony book boom boon boot bore born boss both bout bowl brad brag bran brat bray bred brew brig brim brow buck buff bulb bulk bull bump bunk burn burp burr bury bush busy buzz byte
`

export const SHORT_WORDS: string[] = parseWords(RAW_SHORT_WORDS, 3, 4)
