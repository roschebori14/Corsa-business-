import {describe,expect,it} from 'vitest';
import {
  Baby, Camera, Car, ChefHat, CodeXml, Droplets, Eye, GraduationCap, Hotel, Package,
  Paintbrush, Scale, Scissors, Smartphone, Spool, Truck, Waves, Wrench
} from 'lucide-react';
import {profileServiceNames as extract} from '../lib/profile-services.js';
import {listingIcon} from '../lib/service-icons.js';

describe('public registration descriptions',()=>{
  it.each([
    ['We offer catering',['Catering']],
    ['I do hair installs , sew ins , press on nails and cluster lashes',
      ['Hair installs','Sew ins','Press on nails','Cluster lashes']],
    ['Welcome to our shop. We offer phone repairs, laptops and printing. Call us on 600000000.',
      ['Phone repairs','Laptops','Printing']],
    ['Services:\n• Car wash\n• Oil change\n• Tyre repairs',['Car wash','Oil change','Tyre repairs']],
    ['Tresses, maquillage et soins du visage',['Tresses','Maquillage','Soins du visage']],
    ['1. Haircuts\n2. Shaving\n3. Haircuts',['Haircuts','Shaving']],
    ['Nous offrons des massages et des soins.',['Des massages','Des soins']],
    ['Nous sommes spécialisés en couture et broderie.',['Couture','Broderie']],
    ['I sell baby clothes / shoes & bags',['Baby clothes','Shoes','Bags']],
    ['Cours de maths\nCours de français',['Cours de maths','Cours de français']],
    ['PHOTO SHOOTS; photo shoots; Video editing',['PHOTO SHOOTS','Video editing']]
  ])('extracts clear offers from %s',(input,expected)=>expect(extract(input)).toEqual(expected));

  it.each(['','Fast, reliable and affordable.','We do not offer sewing or repairs.',
    'Our shop is near the bank and open daily.','Prices start from 5000 XAF.',
    'We offer haircuts and braids for 5000 XAF','Call or WhatsApp 600000000',
    'Nous ne proposons pas de cours et de stages.','No classes, no appointments.',
    'A family business serving Buea and Douala.', 'At the corner of Main and First.',
    'Ouvert mardi et vendredi', 'Closed Tuesdays and Thursdays', 'High quality, affordable.',
    'We do not offer:\n• Haircuts\n• Braids', 'Fermé le mardi et le jeudi',
    'We offer <script> and tailoring',null,{}])
  ('keeps ambiguous content out of named offerings (%#)',input=>expect(extract(input)).toEqual([]));
});

describe('dynamic listing symbols',()=>{
  it.each([
    ['Hair installs',Waves],['Sew-ins',Spool],['Press on nails',Paintbrush],
    ['Cluster lashes',Eye],['Eyelash extensions',Eye],['Manucure',Paintbrush],
    ['Réparation de téléphones',Smartphone],['Développement web',CodeXml],
    ['Livraison à domicile',Truck],['Baby clothes',Baby],['Car hire',Car],
    ['Wedding photography',Camera],['Plomberie',Droplets],['REPAIRS',Wrench],
    ['Catering',ChefHat],['Conseil juridique',Scale]
  ])('matches %s outside its usual category',(name,Icon)=>{
    expect(listingIcon({name},'Other')).toBe(Icon);
  });
  it('uses the listing name before its description, and the description before the category',()=>{
    expect(listingIcon({name:'Haircut',description:'Includes home delivery'},'Education')).toBe(Scissors);
    expect(listingIcon({name:'Starter package',description:'Includes wedding photography'},'Education')).toBe(Camera);
    expect(listingIcon({name:'Starter package'},'Education')).toBe(GraduationCap);
    expect(listingIcon({name:'Starter package'},'Hotel & Accommodation')).toBe(Hotel);
    expect(listingIcon({name:'Starter package'},'Other')).toBeNull();
    expect(listingIcon({name:'Starter package'},'Other',true)).toBe(Package);
  });
});
