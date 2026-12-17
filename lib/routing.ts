import { SHIPPED_STORE_IDS, STORES } from './stores.ts'
import type { StoreCategory, StoreId } from './types'

// N3: which store categories a search is about. Plain data the owner can edit: lowercase words or short phrases.
// Written from general knowledge, not from any test query. Accuracy is unmeasured until N4.
export const CATEGORY_KEYWORDS: Record<StoreCategory, string[]> = {
  electronics: [
    'laptop', 'notebook pc', 'computer', 'desktop', 'monitor', 'keyboard', 'mouse', 'headphone', 'headset', 'earphone',
    'earbuds', 'speaker', 'phone', 'smartphone', 'cellphone', 'tablet', 'ipad', 'iphone', 'android', 'charger', 'power bank',
    'usb', 'hdmi', 'ssd', 'hard drive', 'flash drive', 'memory card', 'router', 'webcam', 'camera', 'gpu', 'graphics card',
    'processor', 'motherboard', 'ram', 'console', 'controller', 'gaming', 'smartwatch', 'printer', 'cable', 'adapter',
  ],
  fashion: [
    'shirt', 't shirt', 'tshirt', 'tee', 'polo', 'blouse', 'dress', 'skirt', 'pants', 'jeans', 'shorts', 'jacket', 'hoodie',
    'sweater', 'cardigan', 'coat', 'top', 'leggings', 'underwear', 'brief', 'boxer', 'bra', 'socks', 'shoes', 'sneakers',
    'sandals', 'slippers', 'heels', 'boots', 'bag', 'backpack', 'wallet', 'belt', 'cap', 'hat', 'sapatos', 'tsinelas', 'damit',
    'pantalon', 'palda', 'bestida', 'blusa', 'salawal',
  ],
  home: [
    'bed', 'mattress', 'pillow', 'blanket', 'bedsheet', 'bed sheet', 'comforter', 'curtain', 'towel', 'rug', 'carpet',
    'sofa', 'couch', 'chair', 'table', 'desk', 'cabinet', 'shelf', 'drawer', 'wardrobe', 'lamp', 'storage box', 'hanger',
    'cookware', 'pan', 'pot', 'plate', 'bowl', 'mug', 'cup', 'utensil', 'kitchen', 'unan', 'kumot', 'kaldero', 'kawali',
    'banig', 'kurtina',
  ],
  appliances: [
    'refrigerator', 'fridge', 'freezer', 'washing machine', 'washer', 'dryer', 'aircon', 'air conditioner', 'electric fan',
    'fan', 'microwave', 'oven', 'toaster', 'rice cooker', 'air fryer', 'blender', 'juicer', 'mixer', 'kettle',
    'coffee maker', 'induction cooker', 'stove', 'range hood', 'water heater', 'water dispenser', 'vacuum', 'flat iron',
    'steam iron', 'air purifier', 'dehumidifier', 'television', 'tv', 'sewing machine', 'ref',
  ],
  sports: [
    'basketball', 'football', 'soccer', 'volleyball', 'badminton', 'tennis', 'table tennis', 'golf', 'running shoes',
    'jersey', 'racket', 'racquet', 'shuttlecock', 'ball', 'dumbbell', 'barbell', 'kettlebell', 'yoga mat', 'treadmill',
    'gym', 'fitness', 'workout', 'bicycle', 'bike', 'helmet', 'swimming', 'goggles', 'boxing gloves', 'skateboard',
    'jump rope', 'sports bra',
  ],
  beauty: [
    'lipstick', 'lip tint', 'lip balm', 'foundation', 'concealer', 'powder', 'blush', 'eyeliner', 'mascara', 'eyeshadow',
    'makeup', 'cosmetics', 'skincare', 'moisturizer', 'serum', 'toner', 'cleanser', 'micellar', 'sunscreen', 'sunblock', 'face mask',
    'lotion', 'perfume', 'cologne', 'shampoo', 'conditioner', 'hair dye', 'nail polish', 'facial wash', 'deodorant',
    'body wash', 'pabango',
  ],
  baby: [
    'baby', 'infant', 'newborn', 'toddler', 'diaper', 'wipes', 'baby bottle', 'feeding bottle', 'pacifier', 'stroller',
    'crib', 'car seat', 'baby carrier', 'bib', 'onesie', 'romper', 'teether', 'breast pump', 'baby formula', 'milk formula',
    'nursing', 'playpen', 'walker', 'high chair', 'baby bath', 'lampin', 'sanggol', 'bata', 'bote', 'baby monitor',
  ],
  toys: [
    'toy', 'lego', 'building blocks', 'doll', 'barbie', 'action figure', 'figure', 'plush', 'stuffed toy', 'puzzle',
    'board game', 'card game', 'rc car', 'remote control car', 'drone', 'play set', 'playset', 'kitchen set', 'toy car',
    'hot wheels', 'nerf', 'slime', 'yoyo', 'kite', 'robot toy', 'educational toy', 'die cast', 'diecast', 'laruan',
    'manika',
  ],
  pharmacy: [
    'medicine', 'capsule', 'paracetamol', 'ibuprofen', 'antibiotic', 'cough syrup', 'syrup', 'antacid',
    'vitamin c', 'multivitamin', 'thermometer', 'blood pressure monitor', 'glucometer', 'alcohol',
    'rubbing alcohol', 'hand sanitizer', 'bandage', 'first aid', 'ointment', 'eye drops', 'nasal spray', 'antiseptic',
    'cotton', 'pregnancy test', 'nebulizer', 'gamot', 'pills', 'medical',
  ],
  pets: [
    'pet', 'dog', 'cat', 'puppy', 'kitten', 'dog food', 'cat food', 'pet food', 'kibble', 'cat litter', 'litter box',
    'leash', 'collar', 'harness', 'pet bed', 'cage', 'aquarium', 'fish food', 'bird', 'hamster', 'pet shampoo',
    'flea', 'tick', 'chew toy', 'scratching post', 'pet carrier', 'dog treats', 'aso', 'pusa', 'pakain',
  ],
  books: [
    'book', 'novel', 'paperback', 'hardcover', 'comic', 'manga', 'textbook', 'dictionary', 'notebook', 'planner',
    'journal', 'bible', 'reviewer', 'coloring book', 'libro', 'aklat',
  ],
  hobby: [
    'gunpla', 'model kit', 'paint brush', 'acrylic paint', 'watercolor', 'canvas', 'sketchbook', 'crochet', 'yarn',
    'knitting', 'cross stitch', 'guitar', 'ukulele', 'piano', 'drum', 'trading card', 'tcg', 'craft',
  ],
  supplements: [
    'supplement', 'protein powder', 'whey', 'creatine', 'pre workout', 'bcaa', 'mass gainer', 'collagen', 'fish oil',
    'omega 3', 'probiotic', 'glutathione', 'vitamin', 'multivitamins', 'mineral',
  ],
  watches: [
    'watch', 'wristwatch', 'analog watch', 'digital watch', 'chronograph', 'automatic watch', 'watch strap',
    'watch band', 'relo',
  ],
  outdoor: [
    'tent', 'sleeping bag', 'camping', 'hiking', 'trekking', 'backpacking', 'flashlight', 'headlamp', 'cooler',
    'hammock', 'camping stove', 'water bottle', 'tumbler', 'raincoat', 'umbrella', 'fishing', 'portable chair',
  ],
  general: [],
}

const forms = (word: string): string[] => {
  const out = [word]
  if (word.endsWith('es') && word.length > 4) out.push(word.slice(0, -2))
  if (word.endsWith('s') && word.length > 3) out.push(word.slice(0, -1))
  return out
}
const tokens = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().split(' ').filter(Boolean)
// Two words match when they agree after one trailing "s" or "es" is dropped from either.
const same = (a: string, b: string) => forms(a).some(f => forms(b).includes(f))

const PHRASES = Object.entries(CATEGORY_KEYWORDS).flatMap(([category, words]) =>
  words.map(w => ({ category: category as StoreCategory, words: tokens(w) })))

/** The categories a search names, matched on whole words only ("cap" never matches "capture"). May be empty. */
export function routeQuery(query: string): Set<StoreCategory> {
  const q = tokens(query)
  const found = new Set<StoreCategory>()
  for (const { category, words } of PHRASES) {
    if (!words.length) continue
    for (let i = 0; i + words.length <= q.length; i++) {
      if (words.every((w, j) => same(w, q[i + j]))) { found.add(category); break }
    }
  }
  return found
}

/**
 * The stores to ask, in shipped order: general stores (Lazada) always; stores whose category the search names;
 * if that adds none, the electronics stores (so today's 5 shipped stores are all asked for every search).
 */
export function selectStores(query: string, ids: readonly StoreId[]): StoreId[] {
  // N3c: an unshipped store (Beyond the Box, candidates) is never asked, whatever list the caller passes.
  const shipped = ids.filter(id => SHIPPED_STORE_IDS.includes(id))
  const matched = routeQuery(query)
  const category = (id: StoreId) => STORES[id].category
  const hits = shipped.filter(id => category(id) !== 'general' && matched.has(category(id)))
  const extra = hits.length ? hits : shipped.filter(id => category(id) === 'electronics')
  return [...new Set(shipped.filter(id => category(id) === 'general' || extra.includes(id)))]
}
