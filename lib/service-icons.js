// Match entire words in the public listing, independent of the owner's category.
// Explicit imports keep the rest of the Lucide library out of the public bundle.
import {
  AirVent, Baby, Banknote, BedDouble, Bike, BookOpen, BriefcaseBusiness,
  CakeSlice, Calculator, Camera, Car, ChefHat, CodeXml, Coffee, CookingPot, Croissant,
  Droplets, Dumbbell, Eye, Flower2, Footprints, Gem, GraduationCap, Hammer, HeartPulse,
  Hotel, House, KeyRound, Languages, Laptop, Leaf, Map as MapIcon, Music, Package,
  Paintbrush, PaintRoller, Palette, PartyPopper, PawPrint, Pill, Pizza, Plane, PlugZap,
  Printer, Scale, Scissors, Settings2, ShieldCheck, Shirt, ShoppingBag, Smartphone,
  Smile, Sofa, Sparkles, Spool, SprayCan, Sprout, Stethoscope, Store, Sun, Syringe,
  Truck, Utensils, Video, WashingMachine, Waves, Wifi, Wrench
} from 'lucide-react';

const categories=new Map([
  ['Beauty & Salon',Sparkles],['Barber',Scissors],['Restaurant & Food',Utensils],
  ['Hotel & Accommodation',Hotel],['Health & Clinic',HeartPulse],['Fitness & Wellness',Dumbbell],
  ['Education',GraduationCap],['Automotive & Repair',Car],['Photography & Events',Camera],
  ['Professional Services',BriefcaseBusiness],['Retail & Shopping',Store]
]);

const rules=[
  [Spool,/\b(sew ins?|sewins?|sewing|tissages?|tailor(?:ing)?|couture|retouches?|alterations?|embroidery|broderie)\b/],
  [Waves,/\b(hair installs?|wigs?|weaves?|hair extensions?|perruques?|tresses?|braids?|braiding|locs?|dreadlocks?|twists?|nattes?|brushing|silk press)\b/],
  [Eye,/\b(lashes|lash|eyelashes|eyelash|brows?|eyebrows?|cils?|sourcils?|optique|vision|eye exams?)\b/],
  [Paintbrush,/\b(nails?|manicures?|pedicures?|ongles?|manucures?|nail art|onglerie)\b/],
  [Scissors,/\b(haircuts?|hair cuts?|hair|barber(?:ing)?|shaves?|beards?|fades?|cuts?|coiffure|cheveux|barbe|coupes?|rasage)\b/],
  [Sparkles,/\b(makeup|make up|maquillage|facials?|skincare|skin care|beaute|beauty|soins du visage|waxing|epilation)\b/],
  [Leaf,/\b(massages?|spa|yoga|pilates|wellness|bien etre|relaxation)\b/],
  [Dumbbell,/\b(gym|fitness|personal training|workouts?|musculation|sport|entrainement)\b/],
  [Smile,/\b(dental|dentistry|dentist|teeth|dentiste|dentaire|dents)\b/],
  [Pill,/\b(pharmacy|pharmacie|medicines?|medicaments?)\b/],
  [Syringe,/\b(lab tests?|blood tests?|vaccines?|vaccinations?|injections?|analyses?)\b/],
  [Stethoscope,/\b(medical|medecin|doctor|clinic|clinique|check ups?|nursing|sante|health|physiotherapy)\b/],
  [Camera,/\b(photos?|photography|photoshoots?|shooting|portraits?|photographie|photographe)\b/],
  [Video,/\b(videos?|films?|videography|videographie|filming|montage)\b/],
  [Music,/\b(music|musique|dj|sound|sonorisation|recording|enregistrement|dance|danse)\b/],
  [Flower2,/\b(flowers?|fleurs?|bouquets?|floral)\b/],
  [PartyPopper,/\b(events?|evenements?|parties|party|weddings?|mariages?|decoration|decor|birthday|anniversaire)\b/],
  [CakeSlice,/\b(cakes?|gateaux?|cupcakes?|desserts?|patisserie)\b/],
  [Croissant,/\b(baking|bakery|bread|pastries|pain|boulangerie|viennoiseries?)\b/],
  [Coffee,/\b(coffee|cafe|tea|drinks?|boissons?|juice|jus|smoothies?)\b/],
  [Pizza,/\b(pizzas?)\b/],
  [ChefHat,/\b(catering|traiteur|chef|buffets?)\b/],
  [CookingPot,/\b(meals?|lunch|dinner|food|cooking|cuisine|repas|plats?|restaurant|breakfast|dejeuner)\b/],
  [BedDouble,/\b(rooms?|suites?|lodging|chambres?|hebergement|accommodation|hotel|nuitees?)\b/],
  [Plane,/\b(airport|flights?|aeroport|vols?|travel|voyages?)\b/],
  [MapIcon,/\b(tours?|excursions?|tourism|tourisme|visites?)\b/],
  [Truck,/\b(delivery|deliveries|shipping|courier|livraisons?|expedition|moving|demenagement|transport)\b/],
  [Bike,/\b(bikes?|motorcycles?|motos?|velos?)\b/],
  [Settings2,/\b(oil change|alignment|vidange|diagnostics?|tyres?|tires?|pneus?|engines?|moteurs?|brakes?|freins?)\b/],
  [Car,/\b(cars?|automotive|auto|vehicles?|voitures?|vehicules?|taxi|driving|conduite)\b/],
  [CodeXml,/\b(web|websites?|software|apps?|applications?|logiciels?|programmation|developpement|coding)\b/],
  [Smartphone,/\b(phones?|smartphones?|telephones?|iphone|screen|ecran)\b/],
  [Laptop,/\b(computers?|laptops?|pc|ordinateurs?|informatique)\b/],
  [Wifi,/\b(wifi|internet|networking|networks?|reseaux?)\b/],
  [Printer,/\b(printing|prints?|impressions?|photocopies?|flyers?)\b/],
  [Palette,/\b(logos?|branding|graphic design|illustration|graphisme|design)\b/],
  [Languages,/\b(translation|interpretation|languages?|traduction|langues?|english|anglais|french|francais)\b/],
  [BookOpen,/\b(tutoring|tuition|tutors?|tutorat|lessons?|cours|soutien scolaire|maths?|reading|lecture)\b/],
  [GraduationCap,/\b(training|formations?|education|school|ecole|courses?|coaching|ateliers?|workshops?)\b/],
  [Calculator,/\b(accounting|bookkeeping|comptabilite|tax|taxes|fiscalite|payroll|paie)\b/],
  [Scale,/\b(legal|law|juridique|avocat|droit|notaire)\b/],
  [Banknote,/\b(finance|loans?|credit|transfers?|transferts?|money|momo|banking)\b/],
  [ShieldCheck,/\b(insurance|assurance|security|securite|gardiennage)\b/],
  [BriefcaseBusiness,/\b(consulting|consultancy|conseils?|marketing|management|gestion|recruitment|recrutement)\b/],
  [Droplets,/\b(plumbing|plumber|plomberie|plombier|water|eau|leaks?|fuites?)\b/],
  [Sun,/\b(solar|solaire)\b/],
  [PlugZap,/\b(electric\w*|wiring|cablage)\b/],
  [AirVent,/\b(ac|air conditioning|climatisation|refrigeration)\b/],
  [WashingMachine,/\b(laundry|dry cleaning|pressing|blanchisserie|repassage)\b/],
  [SprayCan,/\b(cleaning|cleaners?|nettoyage|menage|disinfection|desinfection)\b/],
  [PaintRoller,/\b(painting|peinture)\b/],
  [Hammer,/\b(carpentry|menuiserie|masonry|maconnerie|construction|roofing|renovation|toiture|welding|soudure)\b/],
  [Wrench,/\b(repairs?|maintenance|reparations?|depannage|mechanic|mecanique|entretien)\b/],
  [House,/\b(real estate|immobilier|housing|appartements?|apartments?|houses?|maisons?)\b/],
  [KeyRound,/\b(rentals?|locations?|locksmith|serrurerie)\b/],
  [Sprout,/\b(garden\w*|jardin\w*|landscaping|farming|agriculture|farm|plants?|plantes?)\b/],
  [PawPrint,/\b(pets?|animals?|veterinary|veterinaire|animaux|dogs?|chiens?)\b/],
  [Baby,/\b(baby|babies|bebe|bebes|childcare|daycare|creche|garderie|babysitting)\b/],
  [Footprints,/\b(shoes?|footwear|sneakers?|chaussures?|sandals?|sandales?)\b/],
  [ShoppingBag,/\b(bags?|handbags?|sacs?|shopping|boutique|retail|wholesale|gros|detail)\b/],
  [Shirt,/\b(dresses|dress|shirts?|jeans|clothes|clothing|fashion|robes?|chemises?|mode|vetements?|tenues?|outfits?)\b/],
  [Gem,/\b(jewell?ery|bijoux|bijouterie|rings?|bagues?)\b/],
  [Sofa,/\b(furniture|sofas?|meubles?|canapes?)\b/]
];

function match(text){
  if(!text)return null;
  const words=String(text).normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  return rules.find(([,pattern])=>pattern.test(words))?.[0]||null;
}

export function listingIcon(item,category,product=false){
  const specific=match(item.name)||match(item.description);
  if(specific)return specific;
  if(product)return Package;
  if(category==='Health & Clinic'&&/consultation/i.test(item.name))return Stethoscope;
  return categories.get(category)||null;
}
