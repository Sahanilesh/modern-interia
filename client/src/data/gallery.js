import { unsplash } from '../utils/images.js';

/**
 * GALLERY DATA (placeholder).
 *
 * All images are INSPIRATION photographs from Unsplash, not Modern Interia work.
 * Later these will come from admin-managed uploads (e.g. Cloudinary + MongoDB)
 * with the same fields: id, category, caption, image { provider, url|id, alt }.
 */
export const GALLERY_CATEGORIES = [
  { value: 'all', label: 'All' },
  { value: 'living', label: 'Living Spaces' },
  { value: 'bedroom', label: 'Bedrooms' },
  { value: 'kitchen', label: 'Kitchens' },
  { value: 'bathroom', label: 'Bathrooms' },
  { value: 'workspace', label: 'Workspaces' },
  { value: 'commercial', label: 'Commercial' },
];

export const GALLERY_ITEMS = [
  { id: 'g01', category: 'living', caption: 'Living room with gallery wall', image: unsplash('1600210492486-724fe5c67fb0', 'Bright living room with a gallery wall, leather sofa and indoor plants') },
  { id: 'g02', category: 'kitchen', caption: 'Island kitchen with black pendants', image: unsplash('1484154218962-a197022b5858', 'White kitchen with an island, black pendant lights and bar stools') },
  { id: 'g03', category: 'bedroom', caption: 'Classic bedroom', image: unsplash('1505693416388-ac5ce068fe85', 'Bedroom with a tufted headboard, bedside lamps and an upholstered bench') },
  { id: 'g04', category: 'workspace', caption: 'Lounge with glass partitions', image: unsplash('1524758631624-e2822e304c36', 'Office lounge with designer chairs, a floor lamp and glass partitions') },
  { id: 'g05', category: 'living', caption: 'Open-plan living with timber wall', image: unsplash('1600607687939-ce8a6c25118c', 'Open-plan living room with a white sofa and a timber feature wall') },
  { id: 'g06', category: 'bathroom', caption: 'Minimal bathroom', image: unsplash('1604709177225-055f99402ea3', 'Modern bathroom with a freestanding tub, round mirrors and grey stone walls') },
  { id: 'g07', category: 'commercial', caption: 'Retail display', image: unsplash('1441986300917-64674bd600d8', 'Clothing store with wooden display shelving and pendant lights') },
  { id: 'g08', category: 'kitchen', caption: 'Blue and marble kitchen', image: unsplash('1588854337236-6889d631faa8', 'Kitchen with blue cabinets, marble island and wooden flooring') },
  { id: 'g09', category: 'living', caption: 'Neutral lounge', image: unsplash('1616486338812-3dadae4b4ace', 'Neutral living room with a large sectional sofa and round coffee table') },
  { id: 'g10', category: 'bedroom', caption: 'Hotel-style bedroom', image: unsplash('1631049307264-da0ec9d70304', 'Bedroom with a padded headboard, bedside lamps and city view') },
  { id: 'g11', category: 'workspace', caption: 'Green study corner', image: unsplash('1600494603989-9650cf6ddd3d', 'Home study with a green wall, desk and natural light') },
  { id: 'g12', category: 'commercial', caption: 'Café lounge seating', image: unsplash('1538688525198-9b88f6f53126', 'Café lounge with grey sofas, black chairs and exposed brick') },
  { id: 'g13', category: 'living', caption: 'Dining with green chairs', image: unsplash('1617806118233-18e1de247200', 'Dining area with green velvet chairs and a sculptural chandelier') },
  { id: 'g14', category: 'bathroom', caption: 'Bathroom with timber slats', image: unsplash('1631889993959-41b4e9c6e3c5', 'Bathroom with a bathtub, timber slat panel and wall-hung vanity') },
  { id: 'g15', category: 'kitchen', caption: 'Brass tap detail', image: unsplash('1565538810643-b5bdb714032a', 'Kitchen counter with a brass tap, herbs and white cabinets') },
  { id: 'g16', category: 'living', caption: 'Rattan pendant living room', image: unsplash('1615529182904-14819c35db37', 'Living room with rattan pendant lights and a soft grey sofa') },
  { id: 'g17', category: 'workspace', caption: 'Corridor with slatted ceiling', image: unsplash('1497366216548-37526070297c', 'Office corridor with a slatted ceiling and glass-walled rooms') },
  { id: 'g18', category: 'bedroom', caption: 'Bright bedroom', image: unsplash('1595526114035-0d45ed16cfbf', 'Bright bedroom with white bedding and a dark lounge chair') },
];
