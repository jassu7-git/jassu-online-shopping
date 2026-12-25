import io
import math
import random
from datetime import timedelta
from decimal import Decimal
from django.contrib.auth import get_user_model
from django.core.files.base import ContentFile
from django.core.management.base import BaseCommand
from django.utils import timezone
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from accounts.models import Address, UserProfile
from orders.models import Coupon, Order, OrderItem
from payments.models import Payment
from products.models import Brand, Category, Product, ProductImage, ProductReview
from wishlist.models import Wishlist

User = get_user_model()


CATEGORY_DATA = [
    ('Electronics', 'electronics', 'Headphones, speakers, cameras & smart audio gear', 'Headphones', ('#0F172A', '#1E3A8A', '#38BDF8')),
    ('Mobiles', 'mobiles', '5G flagship smartphones, foldables & everyday phones', 'Smartphone', ('#111827', '#312E81', '#818CF8')),
    ('Laptops', 'laptops', 'Ultrabooks, gaming rigs & creator workstations', 'Laptop', ('#0B192C', '#1D4ED8', '#60A5FA')),
    ('Fashion – Men', 'fashion-men', 'Shirts, jackets, denim, ethnic & everyday essentials', 'Shirt', ('#1E293B', '#334155', '#F59E0B')),
    ('Fashion – Women', 'fashion-women', 'Dresses, kurtas, blazers, tops & seasonal styles', 'Sparkles', ('#4C1D3D', '#9D174D', '#F9A8D4')),
    ('Shoes', 'shoes', 'Running sneakers, formal oxfords, boots & sliders', 'Footprints', ('#0F172A', '#0F766E', '#5EEAD4')),
    ('Watches', 'watches', 'Analog chronographs, smartwatches & luxury dials', 'Watch', ('#1C1917', '#44403C', '#D6B15E')),
    ('Home Appliances', 'home-appliances', 'Air fryers, coffee makers, vacuums & kitchen tech', 'Home', ('#164E63', '#0E7490', '#67E8F9')),
    ('Furniture', 'furniture', 'Ergonomic chairs, sofas, desks & modern decor', 'Armchair', ('#3B2F2F', '#78350F', '#FCD34D')),
    ('Beauty Products', 'beauty-products', 'Skincare serums, fragrances, makeup & grooming', 'Flower2', ('#4A1942', '#86198F', '#F0ABFC')),
    ('Grocery', 'grocery', 'Organic pantry staples, coffee, snacks & wellness', 'ShoppingBasket', ('#14532D', '#15803D', '#86EFAC')),
    ('Accessories', 'accessories', 'Backpacks, sunglasses, wallets, cables & cases', 'Briefcase', ('#1E1B4B', '#4338CA', '#A5B4FC')),
]

# 36 rich commercial products (3 per category)
PRODUCTS_DATA = [
    # Electronics
    ('JOS-EL-101', 'Sony WH-1000XM5 Wireless ANC Headphones', 'Electronics', 'Sony', 34990, 20, 28,
     ['Black', 'Silver', 'Midnight Blue'], [], 4.8, 1240, True, True, False, True, True,
     ['Industry-leading Active Noise Cancellation with 8 microphones', 'Up to 30 hours battery life with quick charging', 'Multipoint Bluetooth 5.2 & Hi-Res Audio LDAC'],
     {'Driver Size': '30 mm', 'Battery Life': '30 Hours', 'Connectivity': 'Bluetooth 5.2, 3.5mm', 'Weight': '250 g', 'Warranty': '1 Year Sony India'},
     'headphones'),
    ('JOS-EL-102', 'boAt Airdopes 141 ANC TWS Earbuds', 'Electronics', 'boAt', 4990, 62, 110,
     ['Obsidian Black', 'Pearl White', 'Sage Green'], [], 4.3, 3420, True, True, False, False, True,
     ['32 dB Active Noise Cancellation', '42 Hours Total Playback with ASAP Charge', 'IPX5 Water & Sweat Resistance'],
     {'Driver Size': '10 mm', 'Playback': '42 Hours', 'Latency': '50 ms BEAST Mode', 'Warranty': '1 Year'},
     'earbuds'),
    ('JOS-EL-103', 'JBL Charge 5 Portable Bluetooth Speaker', 'Electronics', 'JBL', 18999, 26, 35,
     ['Teal', 'Black', 'Red'], [], 4.7, 980, False, True, True, True, False,
     ['Bold JBL Original Pro Sound with dedicated tweeter', 'IP67 waterproof and dustproof build', '20 hours playtime + built-in powerbank'],
     {'Output Power': '40 W RMS', 'Battery': '20 Hours', 'Waterproof': 'IP67', 'Warranty': '1 Year'},
     'speaker'),

    # Mobiles
    ('JOS-MB-201', 'Apple iPhone 16 Pro (256 GB)', 'Mobiles', 'Apple', 129900, 6, 18,
     ['Desert Titanium', 'Black Titanium', 'Natural Titanium'], ['128 GB', '256 GB', '512 GB'], 4.9, 1850, True, True, True, True, False,
     ['A18 Pro chip with 6-core GPU & Apple Intelligence', '48 MP Fusion Camera with 5x Telephoto zoom', 'Grade 5 Titanium frame with 6.3-inch Super Retina XDR'],
     {'Display': '6.3" OLED 120Hz', 'Processor': 'A18 Pro', 'Camera': '48MP + 48MP + 12MP', 'Storage': '256 GB', 'Warranty': '1 Year Apple'},
     'phone'),
    ('JOS-MB-202', 'Samsung Galaxy S24 Ultra 5G (512 GB)', 'Mobiles', 'Samsung', 139999, 14, 15,
     ['Titanium Gray', 'Titanium Black', 'Titanium Violet'], ['256 GB', '512 GB'], 4.8, 1410, True, True, False, True, True,
     ['Built-in S Pen with Galaxy AI Circle to Search', '200 MP Quad Tele System camera', 'Snapdragon 8 Gen 3 with 5000 mAh battery'],
     {'Display': '6.8" Dynamic AMOLED 2X', 'Processor': 'Snapdragon 8 Gen 3', 'RAM': '12 GB', 'Battery': '5000 mAh'},
     'phone'),
    ('JOS-MB-203', 'OnePlus 13R 5G (12 GB / 256 GB)', 'Mobiles', 'OnePlus', 44999, 11, 44,
     ['Astral Trail', 'Nebula Noir'], ['128 GB', '256 GB'], 4.6, 860, True, False, True, True, True,
     ['6000 mAh Silicon-Carbon battery with 80W SUPERVOOC', '120Hz ProXDR LTPO flat display', 'Sony LYT-700 50 MP OIS main camera'],
     {'Display': '6.78" LTPO AMOLED', 'Charging': '80W Fast Charge', 'Battery': '6000 mAh', 'OS': 'OxygenOS 15'},
     'phone'),

    # Laptops
    ('JOS-LP-301', 'Apple MacBook Air 13" M3 (16 GB / 512 GB)', 'Laptops', 'Apple', 134900, 10, 14,
     ['Midnight', 'Starlight', 'Space Gray'], ['256 GB', '512 GB'], 4.9, 920, True, True, True, True, False,
     ['Blazing-fast Apple M3 8-core CPU & 10-core GPU', 'Up to 18 hours all-day battery life', 'Fanless silent aluminum unibody design'],
     {'RAM': '16 GB Unified', 'Storage': '512 GB SSD', 'Display': '13.6" Liquid Retina', 'Weight': '1.24 kg'},
     'laptop'),
    ('JOS-LP-302', 'Dell XPS 14 Intel Core Ultra 7 Laptop', 'Laptops', 'Dell', 154990, 15, 9,
     ['Platinum Silver', 'Graphite'], ['512 GB', '1 TB'], 4.7, 340, False, True, True, True, False,
     ['CNC machined aluminum & Gorilla Glass 3 palmrest', '14.5" 3.2K OLED InfinityEdge display', 'NVIDIA RTX 4050 creator graphics'],
     {'Processor': 'Intel Core Ultra 7', 'RAM': '16 GB LPDDR5x', 'Storage': '1 TB NVMe', 'Graphics': 'RTX 4050 6GB'},
     'laptop'),
    ('JOS-LP-303', 'HP Victus Gaming Laptop Ryzen 7 RTX 4060', 'Laptops', 'HP', 98990, 22, 22,
     ['Mica Silver', 'Performance Blue'], ['16 GB / 512 GB', '16 GB / 1 TB'], 4.5, 670, True, False, False, True, True,
     ['AMD Ryzen 7 7840HS octa-core performance', '144Hz FHD anti-glare micro-edge display', 'OMEN Tempest dual-fan thermal cooling'],
     {'GPU': 'NVIDIA RTX 4060 8GB', 'RAM': '16 GB DDR5', 'Refresh Rate': '144 Hz', 'Battery': '70 Wh'},
     'laptop'),

    # Fashion – Men
    ('JOS-FM-401', "Levi's 511 Slim Fit Stretch Denim Jeans", 'Fashion – Men', "Levi's", 3999, 35, 65,
     ['Dark Indigo', 'Jet Black', 'Mid Wash'], ['30', '32', '34', '36'], 4.5, 1120, True, True, False, False, True,
     ['Cotton-elastane comfort stretch fabric', 'Classic mid-rise slim leg silhouette', 'Iconic five-pocket styling with brass rivets'],
     {'Material': '98% Cotton, 2% Elastane', 'Fit': 'Slim Fit', 'Care': 'Machine Wash Cold', 'Origin': 'India'},
     'apparel'),
    ('JOS-FM-402', 'Allen Solly Linen Blend Tailored Casual Shirt', 'Fashion – Men', 'Allen Solly', 2799, 30, 58,
     ['Sky Blue', 'Olive', 'White', 'Navy'], ['S', 'M', 'L', 'XL', 'XXL'], 4.4, 740, False, True, True, True, False,
     ['Breathable European linen-cotton weave', 'Button-down collar ideal for office or weekend', 'Pre-washed for ultra-soft handfeel'],
     {'Fabric': '55% Linen, 45% Cotton', 'Sleeve': 'Full Sleeve', 'Fit': 'Regular Fit'},
     'apparel'),
    ('JOS-FM-403', 'Puma Essentials Padded Bomber Jacket', 'Fashion – Men', 'Puma', 5499, 42, 32,
     ['Charcoal', 'Forest Green', 'Burgundy'], ['M', 'L', 'XL'], 4.6, 480, True, False, True, False, True,
     ['Wind-resistant outer shell with warm fleece lining', 'Zippered side pockets & interior stash pocket', 'Ribbed cuffs and hem lock in warmth'],
     {'Material': '100% Recycled Polyester', 'Closure': 'Full Zip', 'Season': 'Autumn / Winter'},
     'apparel'),

    # Fashion – Women
    ('JOS-FW-501', 'Zara Floral Satin Midi Wrap Dress', 'Fashion – Women', 'Zara', 4590, 28, 40,
     ['Rose Ivory', 'Emerald', 'Midnight'], ['XS', 'S', 'M', 'L', 'XL'], 4.7, 690, True, True, True, True, False,
     ['Flowing matte satin drape with flattering tie waist', 'V-neckline with flutter short sleeves', 'Perfect for brunches, dinners & festive outings'],
     {'Fabric': '100% Viscose Satin', 'Length': 'Midi', 'Neckline': 'V-Neck'},
     'dress'),
    ('JOS-FW-502', 'Biba Embroidered Chanderi Kurta Set', 'Fashion – Women', 'Biba', 4999, 38, 52,
     ['Mustard Gold', 'Royal Teal', 'Blush Pink'], ['S', 'M', 'L', 'XL'], 4.6, 845, True, True, False, True, True,
     ['Hand-detailed zari yoke embroidery', 'Includes matching palazzo pants & organza dupatta', 'Breathable cotton inner lining'],
     {'Fabric': 'Chanderi Silk Blend', 'Occasion': 'Festive & Ethnic', 'Pieces': '3-Piece Set'},
     'dress'),
    ('JOS-FW-503', 'H&M Structured Double-Breasted Blazer', 'Fashion – Women', 'H&M', 3999, 25, 29,
     ['Warm Beige', 'Classic Black', 'Slate'], ['XS', 'S', 'M', 'L'], 4.5, 410, False, False, True, True, False,
     ['Crisp tailored shoulders with horn-effect buttons', 'Fully lined smooth satin interior', 'Versatile day-to-night office staple'],
     {'Fabric': 'Polyester-Viscose Twill', 'Fit': 'Relaxed Tailored', 'Care': 'Dry Clean'},
     'dress'),

    # Shoes
    ('JOS-SH-601', 'Nike Air Pegasus 41 Road Running Shoes', 'Shoes', 'Nike', 11895, 20, 48,
     ['White/Cobalt', 'Black/Volt', 'Wolf Gray'], ['UK 7', 'UK 8', 'UK 9', 'UK 10', 'UK 11'], 4.8, 1290, True, True, True, True, False,
     ['Responsive ReactX foam midsole with dual Air Zoom units', 'Breathable engineered mesh upper', 'Waffle-inspired rubber outsole for multi-surface grip'],
     {'Category': 'Road Running', 'Weight': '297 g', 'Cushioning': 'ReactX + Dual Air Zoom'},
     'shoe'),
    ('JOS-SH-602', 'Adidas Ultraboost Light Sneakers', 'Shoes', 'Adidas', 18999, 32, 30,
     ['Core Black', 'Cloud White', 'Solar Red'], ['UK 7', 'UK 8', 'UK 9', 'UK 10'], 4.7, 810, True, True, False, False, True,
     ['30% lighter Light BOOST energy-return midsole', 'Sock-like Primeknit+ adaptive upper', 'Continental rubber outsole for wet traction'],
     {'Upper': 'Primeknit+', 'Midsole': 'Light BOOST', 'Outsole': 'Continental Rubber'},
     'shoe'),
    ('JOS-SH-603', 'Clarks Tilden Cap Leather Formal Oxfords', 'Shoes', 'Clarks', 6499, 24, 38,
     ['Dark Tan', 'Classic Black'], ['UK 7', 'UK 8', 'UK 9', 'UK 10'], 4.5, 530, False, False, False, True, False,
     ['Full-grain supple leather upper', 'OrthoLite cushioned footbed for 12-hour comfort', 'Flexible TPR sole with timeless cap-toe'],
     {'Material': 'Genuine Leather', 'Closure': 'Lace-Up', 'Occasion': 'Formal / Business'},
     'shoe'),

    # Watches
    ('JOS-WT-701', 'Fossil Grant Chronograph Leather Watch', 'Watches', 'Fossil', 12495, 30, 34,
     ['Brown/Navy', 'Black/Silver', 'Tan/Cream'], ['44 mm'], 4.7, 1040, True, True, False, True, True,
     ['Classic Roman numeral dial with 3 sub-dials', 'Interchangeable genuine leather strap', '5 ATM water resistance with stainless steel case'],
     {'Case Size': '44 mm', 'Movement': 'Quartz Chronograph', 'Water Resistance': '5 ATM', 'Warranty': '2 Years'},
     'watch'),
    ('JOS-WT-702', 'Apple Watch Series 10 GPS (46 mm)', 'Watches', 'Apple', 49900, 8, 22,
     ['Jet Black', 'Rose Gold', 'Silver Aluminum'], ['42 mm', '46 mm'], 4.9, 760, True, True, True, True, False,
     ['Thinnest Apple Watch ever with wide-angle OLED display', 'Sleep apnea alerts, ECG & blood oxygen tracking', 'Fast charge to 80% in just 30 minutes'],
     {'Case': '46 mm Aluminum', 'Waterproof': '50 m', 'Connectivity': 'GPS + Wi-Fi + Bluetooth'},
     'watch'),
    ('JOS-WT-703', 'Titan Edge Ultra-Slim Ceramic Watch', 'Watches', 'Titan', 16995, 18, 25,
     ['Matte Black', 'Arctic White'], ['40 mm'], 4.6, 510, False, False, True, True, False,
     ['World-class ultra-slim 4.4 mm profile', 'Scratch-resistant sapphire crystal glass', 'Hypoallergenic ceramic bracelet'],
     {'Thickness': '4.4 mm', 'Glass': 'Sapphire Crystal', 'Movement': 'Titan Edge Quartz'},
     'watch'),

    # Home Appliances
    ('JOS-HA-801', 'Philips Digital Air Fryer HD9252/90 (4.1L)', 'Home Appliances', 'Philips', 11995, 34, 62,
     ['Matte Black'], ['4.1 L', '6.2 L'], 4.7, 2310, True, True, False, True, True,
     ['Rapid Air Technology cooks with up to 90% less fat', 'Touchscreen with 7 preset cooking modes', 'Dishwasher-safe QuickClean basket'],
     {'Capacity': '4.1 Liters', 'Power': '1400 W', 'Control': 'Digital Touch', 'Warranty': '2 Years'},
     'appliance'),
    ('JOS-HA-802', 'Dyson V12 Detect Slim Cordless Vacuum', 'Home Appliances', 'Dyson', 55900, 12, 12,
     ['Nickel/Yellow'], [], 4.8, 430, False, True, True, True, False,
     ['Laser Fluffy Optic head reveals invisible dust', 'Piezo sensor counts & adjusts suction automatically', 'Up to 60 minutes fade-free runtime'],
     {'Weight': '2.2 kg', 'Runtime': '60 Minutes', 'Filtration': 'Whole-machine HEPA'},
     'appliance'),
    ('JOS-HA-803', 'Philips Barista Brew Espresso Coffee Maker', 'Home Appliances', 'Philips', 29995, 20, 19,
     ['Brushed Steel', 'Obsidian Black'], [], 4.6, 315, True, False, True, True, False,
     ['15-bar Italian pump for rich golden crema', 'Integrated conical burr grinder with 15 settings', 'Commercial-style steam wand for latte art'],
     {'Pressure': '15 Bar', 'Water Tank': '2.0 L', 'Material': 'Stainless Steel'},
     'appliance'),

    # Furniture
    ('JOS-FU-901', 'IKEA Markus Ergonomic High-Back Office Chair', 'Furniture', 'IKEA', 16990, 18, 24,
     ['Vissle Dark Gray', 'Glose Black'], [], 4.6, 890, True, True, False, True, False,
     ['Breathable mesh backrest with built-in lumbar support', 'Adjustable tilt tension and lock mechanism', '10-year limited structural warranty'],
     {'Max Load': '110 kg', 'Material': 'Mesh & Molded Foam', 'Warranty': '10 Years'},
     'chair'),
    ('JOS-FU-902', 'Wakefit Solitaire Solid Sheesham Wood Study Desk', 'Furniture', 'Wakefit', 14999, 32, 16,
     ['Honey Oak', 'Walnut'], ['120x60 cm', '150x70 cm'], 4.5, 420, False, False, True, True, True,
     ['100% kiln-dried solid Sheesham hardwood', 'Two soft-close drawers with concealed cable tray', 'Warm satin lacquer protective finish'],
     {'Wood': 'Solid Sheesham', 'Finish': 'Walnut Satin', 'Assembly': 'Free Installation'},
     'desk'),
    ('JOS-FU-903', 'Urban Ladder Accent Lounge Armchair', 'Furniture', 'Urban Ladder', 21999, 28, 11,
     ['Teal Velvet', 'Mustard Linen', 'Charcoal'], [], 4.7, 265, True, False, True, True, False,
     ['Mid-century silhouette with tapered ash-wood legs', 'High-density pocket-coil plush cushioning', 'Stain-resistant upholstery fabric'],
     {'Upholstery': 'Premium Velvet', 'Frame': 'Solid Rubberwood', 'Warranty': '3 Years'},
     'chair'),

    # Beauty Products
    ('JOS-BP-1001', "L'Oréal Paris Revitalift 1.5% Hyaluronic Acid Serum", 'Beauty Products', "L'Oréal", 999, 26, 95,
     ['30 ml'], ['15 ml', '30 ml'], 4.6, 2890, True, True, False, True, True,
     ['Visibly plumps and hydrates skin in 1 week', 'Dual micro & macro hyaluronic acid molecules', 'Fragrance-free, dermatologist validated formula'],
     {'Volume': '30 ml', 'Skin Type': 'All Skin Types', 'Key Active': '1.5% Hyaluronic Acid'},
     'bottle'),
    ('JOS-BP-1002', 'Minimalist Niacinamide 10% + Zinc Face Serum', 'Beauty Products', 'Minimalist', 599, 15, 130,
     ['30 ml'], ['30 ml'], 4.5, 3920, True, True, False, False, False,
     ['Reduces acne marks, blemishes & excess sebum', 'Improves skin barrier texture visibly', 'Non-comedogenic & silicone-free'],
     {'Volume': '30 ml', 'pH Level': '5.5 – 6.5', 'Formulation': 'Vegan & Fragrance-free'},
     'bottle'),
    ('JOS-BP-1003', 'Forest Essentials Soundarya Radiance Gift Box', 'Beauty Products', 'Forest Essentials', 4750, 10, 26,
     ['Luxury Gold Box'], [], 4.8, 370, False, False, True, True, False,
     ['Infused with 24K Gold Bhasma & Kashmiri saffron', 'Includes cream, mist, serum & travel pouch', 'Ayurvedic cold-pressed botanical actives'],
     {'Contents': '4 Luxury Minis', 'Origin': 'India', 'Packaging': 'Gift Ready'},
     'bottle'),

    # Grocery
    ('JOS-GR-1101', 'Blue Tokai Attikan Estate Roasted Coffee Beans (500g)', 'Grocery', 'Blue Tokai', 980, 15, 72,
     ['Whole Bean', 'French Press Grind', 'Espresso Grind'], ['250 g', '500 g'], 4.8, 1140, True, True, True, True, False,
     ['Freshly roasted single-estate Arabica from Biligirirangan Hills', 'Tasting notes of dark chocolate, fig & roasted almond', 'Nitrogen-flushed valve pouch preserves aroma'],
     {'Roast': 'Medium Dark', 'Weight': '500 g', 'Origin': 'Chikmagalur / BR Hills'},
     'grocery'),
    ('JOS-GR-1102', 'Organic India Cold-Pressed Extra Virgin Olive Oil (1L)', 'Grocery', 'Organic India', 1499, 25, 64,
     ['1 Liter Tin'], ['500 ml', '1 L'], 4.6, 820, False, True, False, False, True,
     ['First cold-press Mediterranean olives rich in antioxidants', 'Ideal for salads, roasting & healthy sautéing', 'Light, fruity aroma with low acidity (<0.5%)'],
     {'Volume': '1 L', 'Certification': 'Certified Organic', 'Shelf Life': '18 Months'},
     'grocery'),
    ('JOS-GR-1103', 'Happilo Premium California Roasted Almonds (1 kg)', 'Grocery', 'Happilo', 1299, 36, 88,
     ['Natural Unsalted', 'Himalayan Pink Salt'], ['500 g', '1 kg'], 4.7, 2150, True, True, False, True, True,
     ['Crunch-tested jumbo nonpareil almonds', 'Zero cholesterol, rich in Vitamin E & protein', 'Resealable stand-up freshness pack'],
     {'Weight': '1 kg', 'Dietary': 'Gluten-Free, Vegan', 'Pack': 'Resealable Pouch'},
     'grocery'),

    # Accessories
    ('JOS-AC-1201', 'Samsonite GuardIT 2.0 Laptop Backpack (15.6")', 'Accessories', 'Samsonite', 5999, 28, 42,
     ['Carbon Black', 'Navy Blue'], ['22 L', '28 L'], 4.7, 940, True, True, False, True, False,
     ['Dedicated padded compartment for laptops up to 15.6"', 'Water-repellent ballistic weave & smart sleeve', 'Ergonomic airflow back panel for travel'],
     {'Capacity': '22 Liters', 'Laptop Fit': 'Up to 15.6"', 'Warranty': '2 Years Global'},
     'bag'),
    ('JOS-AC-1202', 'Ray-Ban Aviator Classic Polarized Sunglasses', 'Accessories', 'Ray-Ban', 10590, 15, 25,
     ['Gold / G-15 Green', 'Gunmetal / Gray'], ['58 mm', '62 mm'], 4.8, 1280, True, True, False, True, True,
     ['Iconic pilot metal frame with adjustable nose pads', '100% UV400 polarized crystal glass lenses', 'Includes signature leatherette case & cloth'],
     {'Frame': 'Gold Metal', 'Lens': 'Polarized G-15', 'UV Protection': '100% UVA/UVB'},
     'sunglasses'),
    ('JOS-AC-1203', 'Anker MagGo 10000mAh Qi2 Wireless Power Bank', 'Accessories', 'Anker', 6499, 22, 54,
     ['Black', 'White', 'Blue'], [], 4.7, 610, True, False, True, True, False,
     ['Certified 15W Qi2 magnetic fast wireless charging', 'Smart OLED display shows live battery & charge time', 'Built-in foldable kickstand for hands-free viewing'],
     {'Capacity': '10,000 mAh', 'Wireless': '15W Qi2', 'USB-C Output': '27W PD'},
     'battery'),
]


def _load_font(size, bold=False):
    candidates = [
        'C:/Windows/Fonts/segoeuib.ttf' if bold else 'C:/Windows/Fonts/segoeui.ttf',
        'C:/Windows/Fonts/arialbd.ttf' if bold else 'C:/Windows/Fonts/arial.ttf',
    ]
    for path in candidates:
        try:
            return ImageFont.truetype(path, size)
        except OSError:
            continue
    return ImageFont.load_default()


def _hex_to_rgb(h):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def generate_gradient_bg(size, c1, c2, c3):
    w, h = size
    base = Image.new('RGB', size)
    draw = ImageDraw.Draw(base)
    r1, g1, b1 = _hex_to_rgb(c1)
    r2, g2, b2 = _hex_to_rgb(c2)
    for y in range(h):
        t = y / max(h - 1, 1)
        r = int(r1 + (r2 - r1) * t)
        g = int(g1 + (g2 - g1) * t)
        b = int(b1 + (b2 - b1) * t)
        draw.line([(0, y), (w, y)], fill=(r, g, b))
    # Subtle studio glow circle
    glow = Image.new('RGBA', size, (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    ar, ag, ab = _hex_to_rgb(c3)
    gd.ellipse([w * 0.14, h * 0.12, w * 0.86, h * 0.84], fill=(ar, ag, ab, 62))
    gd.ellipse([w * 0.25, h * 0.22, w * 0.75, h * 0.72], fill=(255, 255, 255, 42))
    glow = glow.filter(ImageFilter.GaussianBlur(radius=48))
    return Image.alpha_composite(base.convert('RGBA'), glow).convert('RGB')


def draw_product_illustration(draw, shape, cx, cy, accent, light='#F8FAFC'):
    """Draws crisp studio vector-style product silhouettes centered at (cx, cy)."""
    acc = _hex_to_rgb(accent)
    dark = (15, 23, 42)
    mid = (51, 65, 85)
    white = _hex_to_rgb(light)

    # Podium shadow
    draw.ellipse([cx - 175, cy + 165, cx + 175, cy + 205], fill=(0, 0, 0, 55))

    if shape == 'headphones':
        draw.arc([cx - 150, cy - 170, cx + 150, cy + 110], 180, 360, fill=white, width=28)
        draw.arc([cx - 135, cy - 155, cx + 135, cy + 95], 180, 360, fill=acc, width=8)
        draw.rounded_rectangle([cx - 175, cy - 30, cx - 95, cy + 135], radius=38, fill=dark, outline=acc, width=5)
        draw.rounded_rectangle([cx + 95, cy - 30, cx + 175, cy + 135], radius=38, fill=dark, outline=acc, width=5)
        draw.rounded_rectangle([cx - 150, cy - 10, cx - 108, cy + 115], radius=20, fill=mid)
        draw.rounded_rectangle([cx + 108, cy - 10, cx + 150, cy + 115], radius=20, fill=mid)
    elif shape == 'earbuds':
        draw.rounded_rectangle([cx - 125, cy - 40, cx + 125, cy + 145], radius=65, fill=white, outline=acc, width=5)
        draw.line([cx - 115, cy + 22, cx + 115, cy + 22], fill=mid, width=4)
        draw.ellipse([cx - 10, cy + 68, cx + 10, cy + 88], fill=acc)
        # Two stems above case
        draw.rounded_rectangle([cx - 95, cy - 140, cx - 35, cy - 48], radius=28, fill=dark, outline=acc, width=4)
        draw.rounded_rectangle([cx + 35, cy - 140, cx + 95, cy - 48], radius=28, fill=dark, outline=acc, width=4)
    elif shape == 'speaker':
        draw.rounded_rectangle([cx - 190, cy - 85, cx + 190, cy + 115], radius=82, fill=dark, outline=acc, width=6)
        draw.ellipse([cx - 155, cy - 50, cx - 40, cy + 80], fill=mid, outline=acc, width=6)
        draw.ellipse([cx + 40, cy - 50, cx + 155, cy + 80], fill=mid, outline=acc, width=6)
        draw.ellipse([cx - 115, cy - 10, cx - 80, cy + 40], fill=dark)
        draw.ellipse([cx + 80, cy - 10, cx + 115, cy + 40], fill=dark)
    elif shape == 'phone':
        draw.rounded_rectangle([cx - 95, cy - 190, cx + 95, cy + 175], radius=34, fill=dark, outline=white, width=6)
        draw.rounded_rectangle([cx - 82, cy - 176, cx + 82, cy + 160], radius=24, fill=acc)
        draw.rounded_rectangle([cx - 72, cy - 166, cx + 72, cy + 150], radius=20, fill=(23, 37, 84))
        draw.rounded_rectangle([cx - 28, cy - 162, cx + 28, cy - 144], radius=9, fill=dark)
        draw.ellipse([cx - 48, cy - 60, cx + 48, cy + 36], fill=acc)
        draw.ellipse([cx - 26, cy - 38, cx + 26, cy + 14], fill=white)
        draw.rounded_rectangle([cx - 48, cy + 72, cx + 48, cy + 92], radius=10, fill=white)
        draw.rounded_rectangle([cx - 32, cy + 106, cx + 32, cy + 120], radius=7, fill=(191, 219, 254))
    elif shape == 'laptop':
        draw.rounded_rectangle([cx - 180, cy - 135, cx + 180, cy + 80], radius=18, fill=dark, outline=white, width=5)
        draw.rounded_rectangle([cx - 164, cy - 118, cx + 164, cy + 62], radius=10, fill=acc)
        draw.polygon([(cx - 164, cy + 62), (cx + 164, cy - 55), (cx + 164, cy + 62)], fill=(30, 58, 138))
        draw.rounded_rectangle([cx - 220, cy + 80, cx + 220, cy + 114], radius=14, fill=white)
        draw.rounded_rectangle([cx - 46, cy + 80, cx + 46, cy + 94], radius=6, fill=mid)
    elif shape == 'watch':
        draw.rounded_rectangle([cx - 48, cy - 190, cx + 48, cy + 180], radius=22, fill=dark, outline=mid, width=4)
        draw.ellipse([cx - 110, cy - 115, cx + 110, cy + 105], fill=white, outline=acc, width=10)
        draw.ellipse([cx - 90, cy - 95, cx + 90, cy + 85], fill=dark)
        for i in range(12):
            ang = math.radians(i * 30 - 90)
            x1 = cx + math.cos(ang) * 70
            y1 = (cy - 5) + math.sin(ang) * 70
            x2 = cx + math.cos(ang) * 80
            y2 = (cy - 5) + math.sin(ang) * 80
            draw.line([(x1, y1), (x2, y2)], fill=acc if i % 3 == 0 else white, width=4 if i % 3 == 0 else 2)
        draw.line([(cx, cy - 5), (cx + 38, cy - 34)], fill=white, width=6)
        draw.line([(cx, cy - 5), (cx - 18, cy - 54)], fill=white, width=5)
        draw.ellipse([cx - 8, cy - 13, cx + 8, cy + 3], fill=acc)
    elif shape == 'shoe':
        draw.rounded_rectangle([cx - 190, cy + 62, cx + 195, cy + 125], radius=30, fill=white)
        draw.polygon([
            (cx - 175, cy + 62), (cx - 140, cy - 95), (cx - 45, cy - 50),
            (cx + 35, cy - 90), (cx + 185, cy + 28), (cx + 185, cy + 62),
        ], fill=dark, outline=acc, width=6)
        draw.line([(cx - 120, cy + 20), (cx + 140, cy + 20)], fill=acc, width=10)
        draw.line([(cx - 30, cy - 28), (cx + 28, cy - 42)], fill=white, width=6)
        draw.line([(cx - 8, cy - 10), (cx + 50, cy - 24)], fill=white, width=6)
    elif shape in ('apparel', 'dress'):
        draw.polygon([
            (cx - 65, cy - 155), (cx + 65, cy - 155), (cx + 185, cy - 60),
            (cx + 135, cy + 8), (cx + 95, cy - 25), (cx + 105 if shape == 'apparel' else cx + 145, cy + 150),
            (cx - 105 if shape == 'apparel' else cx - 145, cy + 150), (cx - 95, cy - 25),
            (cx - 135, cy + 8), (cx - 185, cy - 60),
        ], fill=white, outline=acc, width=6)
        draw.arc([cx - 45, cy - 180, cx + 45, cy - 115], 0, 180, fill=acc, width=8)
        if shape == 'dress':
            draw.line([(cx - 92, cy - 5), (cx + 92, cy - 5)], fill=acc, width=12)
        else:
            draw.line([(cx, cy - 115), (cx, cy + 150)], fill=acc, width=4)
    elif shape == 'appliance':
        draw.rounded_rectangle([cx - 125, cy - 150, cx + 125, cy + 150], radius=40, fill=dark, outline=acc, width=6)
        draw.rounded_rectangle([cx - 85, cy - 110, cx + 85, cy - 25], radius=16, fill=acc)
        draw.rounded_rectangle([cx - 95, cy + 5, cx + 95, cy + 118], radius=22, fill=mid, outline=white, width=4)
        draw.rounded_rectangle([cx - 22, cy + 32, cx + 22, cy + 92], radius=10, fill=white)
    elif shape in ('chair', 'desk'):
        if shape == 'chair':
            draw.rounded_rectangle([cx - 95, cy - 170, cx + 95, cy + 15], radius=28, fill=dark, outline=acc, width=6)
            draw.rounded_rectangle([cx - 120, cy + 15, cx + 120, cy + 68], radius=20, fill=acc)
            draw.line([(cx - 78, cy + 68), (cx - 102, cy + 165)], fill=white, width=14)
            draw.line([(cx + 78, cy + 68), (cx + 102, cy + 165)], fill=white, width=14)
        else:
            draw.rounded_rectangle([cx - 190, cy - 50, cx + 190, cy - 10], radius=12, fill=acc)
            draw.rounded_rectangle([cx - 170, cy - 10, cx - 140, cy + 155], radius=8, fill=white)
            draw.rounded_rectangle([cx + 140, cy - 10, cx + 170, cy + 155], radius=8, fill=white)
            draw.rounded_rectangle([cx + 25, cy - 10, cx + 145, cy + 72], radius=8, fill=dark, outline=white, width=3)
    elif shape == 'bottle':
        draw.rounded_rectangle([cx - 62, cy - 90, cx + 62, cy + 155], radius=26, fill=white, outline=acc, width=6)
        draw.rounded_rectangle([cx - 24, cy - 165, cx + 24, cy - 90], radius=8, fill=dark)
        draw.rounded_rectangle([cx - 48, cy - 22, cx + 48, cy + 96], radius=12, fill=acc)
        draw.line([(cx - 30, cy + 20), (cx + 30, cy + 20)], fill=white, width=6)
        draw.line([(cx - 22, cy + 48), (cx + 22, cy + 48)], fill=white, width=4)
    elif shape == 'grocery':
        draw.rounded_rectangle([cx - 110, cy - 145, cx + 110, cy + 150], radius=28, fill=white, outline=acc, width=6)
        draw.rounded_rectangle([cx - 92, cy - 125, cx + 92, cy - 82], radius=10, fill=dark)
        draw.ellipse([cx - 58, cy - 40, cx + 58, cy + 76], fill=acc)
        draw.ellipse([cx - 34, cy - 16, cx + 34, cy + 52], fill=white)
        draw.rounded_rectangle([cx - 64, cy + 98, cx + 64, cy + 118], radius=8, fill=dark)
    elif shape == 'bag':
        draw.arc([cx - 48, cy - 175, cx + 48, cy - 95], 180, 360, fill=white, width=14)
        draw.rounded_rectangle([cx - 120, cy - 125, cx + 120, cy + 155], radius=48, fill=dark, outline=acc, width=6)
        draw.rounded_rectangle([cx - 88, cy + 12, cx + 88, cy + 118], radius=24, fill=mid, outline=white, width=3)
        draw.line([(cx - 68, cy - 22), (cx + 68, cy - 22)], fill=acc, width=8)
    elif shape == 'sunglasses':
        draw.rounded_rectangle([cx - 185, cy - 55, cx - 22, cy + 68], radius=50, fill=dark, outline=acc, width=10)
        draw.rounded_rectangle([cx + 22, cy - 55, cx + 185, cy + 68], radius=50, fill=dark, outline=acc, width=10)
        draw.arc([cx - 28, cy - 38, cx + 28, cy + 12], 180, 360, fill=acc, width=10)
        draw.line([(cx - 155, cy - 22), (cx - 115, cy - 38)], fill=white, width=6)
        draw.line([(cx + 52, cy - 22), (cx + 92, cy - 38)], fill=white, width=6)
    elif shape == 'battery':
        draw.rounded_rectangle([cx - 95, cy - 155, cx + 95, cy + 150], radius=34, fill=dark, outline=acc, width=6)
        draw.ellipse([cx - 56, cy - 82, cx + 56, cy + 30], outline=acc, width=8)
        draw.polygon([(cx + 8, cy - 56), (cx - 18, cy - 18), (cx + 2, cy - 18), (cx - 10, cy + 12), (cx + 22, cy - 28), (cx + 2, cy - 28)], fill=acc)
        draw.rounded_rectangle([cx - 52, cy + 68, cx + 52, cy + 108], radius=10, fill=mid)


def render_product_png(name, brand, category, discount_pct, palette, shape, variant=0):
    size = (800, 800)
    c1, c2, c3 = palette
    if variant == 1:
        c1, c2 = c2, c1
    img = generate_gradient_bg(size, c1, c2, c3).convert('RGBA')
    overlay = Image.new('RGBA', size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)

    # Subtle framing ring
    draw.rounded_rectangle([28, 28, 772, 772], radius=44, outline=(255, 255, 255, 36), width=3)

    # Center illustration
    draw_product_illustration(draw, shape, 400, 350, c3)

    # Brand pill top-left
    font_sm = _load_font(22, bold=True)
    font_md = _load_font(28, bold=True)
    brand_txt = brand.upper()
    bw = int(draw.textlength(brand_txt, font=font_sm)) + 40
    draw.rounded_rectangle([54, 54, 54 + bw, 102], radius=24, fill=(15, 23, 42, 185), outline=(255, 255, 255, 70), width=2)
    draw.text((74, 64), brand_txt, fill=(255, 255, 255, 255), font=font_sm)

    # Discount pill top-right
    if discount_pct and discount_pct >= 5:
        d_txt = f"{int(discount_pct)}% OFF"
        dw = int(draw.textlength(d_txt, font=font_sm)) + 36
        draw.rounded_rectangle([746 - dw, 54, 746, 102], radius=24, fill=(234, 88, 12, 240))
        draw.text((746 - dw + 18, 64), d_txt, fill=(255, 255, 255, 255), font=font_sm)

    # Bottom caption strip
    draw.rounded_rectangle([54, 628, 746, 744], radius=26, fill=(15, 23, 42, 195))
    cat_font = _load_font(19, bold=True)
    draw.text((82, 648), category.upper(), fill=_hex_to_rgb(c3) + (255,), font=cat_font)
    short_name = name if len(name) <= 38 else name[:35].rstrip() + '...'
    draw.text((82, 682), short_name, fill=(255, 255, 255, 255), font=font_md)

    final = Image.alpha_composite(img, overlay).convert('RGB')
    buf = io.BytesIO()
    final.save(buf, format='PNG', optimize=True)
    return buf.getvalue()


def render_category_png(name, palette, shape):
    size = (480, 480)
    c1, c2, c3 = palette
    img = generate_gradient_bg(size, c1, c2, c3).convert('RGBA')
    overlay = Image.new('RGBA', size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(overlay)
    layer = Image.new('RGBA', (800, 800), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    draw_product_illustration(ld, shape, 400, 390, c3)
    layer = layer.resize((360, 360), Image.Resampling.LANCZOS)
    overlay.paste(layer, (60, 45), layer)
    final = Image.alpha_composite(img, overlay).convert('RGB')
    buf = io.BytesIO()
    final.save(buf, format='PNG', optimize=True)
    return buf.getvalue()


class Command(BaseCommand):
    help = 'Seeds Jassu Online Shopping with 12 categories, 36 products, local images, coupons, users, reviews, and sample orders.'

    def handle(self, *args, **options):
        self.stdout.write('Seeding Jassu Online Shopping database...')
        random.seed(42)

        # 1. Categories
        cat_map = {}
        cat_palettes = {}
        shape_by_cat = {
            'Electronics': 'headphones',
            'Mobiles': 'phone',
            'Laptops': 'laptop',
            'Fashion – Men': 'apparel',
            'Fashion – Women': 'dress',
            'Shoes': 'shoe',
            'Watches': 'watch',
            'Home Appliances': 'appliance',
            'Furniture': 'chair',
            'Beauty Products': 'bottle',
            'Grocery': 'grocery',
            'Accessories': 'bag',
        }
        for idx, (name, slug, desc, icon, palette) in enumerate(CATEGORY_DATA, start=1):
            cat, created = Category.objects.update_or_create(
                slug=slug,
                defaults={
                    'name': name,
                    'description': desc,
                    'icon': icon,
                    'display_order': idx,
                    'is_active': True,
                },
            )
            if not cat.image:
                png = render_category_png(name, palette, shape_by_cat.get(name, 'bag'))
                cat.image.save(f'cat_{slug}.png', ContentFile(png), save=True)
            cat_map[name] = cat
            cat_palettes[name] = palette

        # 2. Users
        admin_user, created = User.objects.get_or_create(
            username='admin',
            defaults={
                'email': 'admin@jassushop.com',
                'first_name': 'Jassu',
                'last_name': 'Admin',
                'is_staff': True,
                'is_superuser': True,
            },
        )
        if created:
            admin_user.set_password('Admin@12345')
            admin_user.save()
        UserProfile.objects.get_or_create(user=admin_user, defaults={'phone': '9876543210'})

        demo_customers = [
            ('rahul', 'rahul@jassushop.com', 'Rahul', 'Sharma', '9820112233', 'Customer@123'),
            ('priya', 'priya@jassushop.com', 'Priya', 'Patel', '9845098765', 'Customer@123'),
            ('ananya', 'ananya@jassushop.com', 'Ananya', 'Verma', '9911223344', 'Customer@123'),
        ]
        customer_users = []
        for uname, email, fn, ln, phone, pwd in demo_customers:
            u, c = User.objects.get_or_create(
                username=uname,
                defaults={'email': email, 'first_name': fn, 'last_name': ln, 'is_staff': False},
            )
            if c:
                u.set_password(pwd)
                u.save()
            UserProfile.objects.get_or_create(user=u, defaults={'phone': phone})
            customer_users.append(u)

        rahul = customer_users[0]
        if not Address.objects.filter(user=rahul).exists():
            Address.objects.create(
                user=rahul,
                full_name='Rahul Sharma',
                phone='9820112233',
                address_line1='402, Sapphire Heights, MG Road',
                address_line2='Indiranagar',
                city='Bengaluru',
                state='Karnataka',
                postal_code='560038',
                address_type='home',
                is_default=True,
            )
            Address.objects.create(
                user=rahul,
                full_name='Rahul Sharma',
                phone='9820112233',
                address_line1='Tower B, 7th Floor, Tech Park',
                address_line2='Outer Ring Road',
                city='Bengaluru',
                state='Karnataka',
                postal_code='560103',
                address_type='work',
                is_default=False,
            )

        # 3. Products & Brands & Images
        deal_end = timezone.now() + timedelta(hours=18)
        seeded_products = []
        for item in PRODUCTS_DATA:
            (code, name, cat_name, brand_name, mrp, disc, stock,
             colors, sizes, rating, rev_cnt, trending, best, new_arr, rec, deal,
             highlights, specs, shape) = item
            brand, _ = Brand.objects.get_or_create(
                name=brand_name,
                defaults={'is_featured': brand_name in ('Apple', 'Samsung', 'Sony', 'Nike', 'Adidas', 'Dyson', 'Fossil', 'Philips')},
            )
            cat = cat_map[cat_name]
            product, _ = Product.objects.update_or_create(
                product_code=code,
                defaults={
                    'name': name,
                    'description': (
                        f"Experience premium quality with the {name} by {brand_name}. "
                        f"Thoughtfully engineered for reliability, style, and everyday comfort, "
                        f"backed by official manufacturer warranty and Jassu Online Shopping's "
                        f"fast delivery and easy 10-day returns."
                    ),
                    'highlights': highlights,
                    'specifications': specs,
                    'category': cat,
                    'brand': brand,
                    'original_price': Decimal(str(mrp)),
                    'discount_percentage': Decimal(str(disc)),
                    'stock': stock,
                    'available_colors': colors,
                    'available_sizes': sizes,
                    'rating_avg': Decimal(str(rating)),
                    'review_count': rev_cnt,
                    'sold_count': random.randint(85, 640),
                    'is_trending': trending,
                    'is_best_seller': best,
                    'is_new_arrival': new_arr,
                    'is_recommended': rec,
                    'is_todays_deal': deal,
                    'deal_ends_at': deal_end if deal else None,
                    'is_active': True,
                },
            )
            if not product.images.exists():
                pal = cat_palettes[cat_name]
                png_main = render_product_png(name, brand_name, cat_name, disc, pal, shape, variant=0)
                img_obj = ProductImage(product=product, alt_text=name, is_primary=True, display_order=0)
                img_obj.image.save(f'{code.lower()}_main.png', ContentFile(png_main), save=True)
                png_alt = render_product_png(name, brand_name, cat_name, disc, pal, shape, variant=1)
                img_alt = ProductImage(product=product, alt_text=f'{name} Alternate View', is_primary=False, display_order=1)
                img_alt.image.save(f'{code.lower()}_alt.png', ContentFile(png_alt), save=True)
            seeded_products.append(product)

        # 4. Reviews
        review_snippets = [
            (5, 'Exceeded my expectations!', 'Superb build quality, fast delivery by Jassu, and genuine sealed packaging. Totally worth the price.'),
            (5, 'Best purchase this season', 'Looks even better in person. Great value after the festive discount and arrived right on schedule.'),
            (4, 'Very good value for money', 'Smooth experience from checkout to doorstep delivery. Performs consistently well in daily use.'),
            (5, 'Authentic and reliable', 'Checked the warranty code on arrival and everything is 100% genuine. Highly recommend Jassu Online Shopping!'),
        ]
        for idx, p in enumerate(seeded_products[:14]):
            u = customer_users[idx % len(customer_users)]
            rating_val, title, comment = review_snippets[idx % len(review_snippets)]
            ProductReview.objects.get_or_create(
                product=p,
                user=u,
                defaults={
                    'rating': rating_val,
                    'title': title,
                    'comment': comment,
                    'is_verified_purchase': True,
                },
            )

        # 5. Coupons
        coupons_data = [
            ('JASSU10', '10% off up to ₹1,500 on orders above ₹999', 'percentage', 10, 999, 1500),
            ('WELCOME200', 'Flat ₹200 off on your order above ₹1,499', 'fixed', 200, 1499, None),
            ('FESTIVE20', '20% off up to ₹3,000 on orders above ₹4,999', 'percentage', 20, 4999, 3000),
            ('FREESHIP', 'Flat ₹49 instant shipping waiver above ₹199', 'fixed', 49, 199, None),
        ]
        for code, desc, dtype, dval, min_amt, max_disc in coupons_data:
            Coupon.objects.get_or_create(
                code=code,
                defaults={
                    'description': desc,
                    'discount_type': dtype,
                    'discount_value': Decimal(str(dval)),
                    'min_order_amount': Decimal(str(min_amt)),
                    'max_discount_amount': Decimal(str(max_disc)) if max_disc else None,
                    'valid_from': timezone.now() - timedelta(days=5),
                    'valid_until': timezone.now() + timedelta(days=180),
                    'is_active': True,
                },
            )

        # 6. Sample Orders for Analytics & Tracking Demo
        if not Order.objects.exists():
            sample_statuses = [
                ('delivered', 12, 'card', 'paid'),
                ('delivered', 10, 'upi', 'paid'),
                ('delivered', 8, 'cod', 'paid'),
                ('delivered', 6, 'card', 'paid'),
                ('out_for_delivery', 4, 'upi', 'paid'),
                ('shipped', 3, 'card', 'paid'),
                ('processing', 1, 'upi', 'paid'),
                ('confirmed', 0, 'cod', 'pending'),
            ]
            for i, (st, days_ago, method, pstatus) in enumerate(sample_statuses):
                cust = customer_users[i % len(customer_users)]
                created_dt = timezone.now() - timedelta(days=days_ago, hours=random.randint(1, 8))
                chosen = random.sample(seeded_products, k=random.randint(1, 2))
                subtotal = sum((pr.selling_price for pr in chosen), Decimal('0.00'))
                mrp_total = sum((pr.original_price for pr in chosen), Decimal('0.00'))
                delivery = Decimal('0.00') if subtotal >= Decimal('499') else Decimal('49.00')
                final_total = subtotal + delivery
                order = Order.objects.create(
                    order_number=f'JOS-2026-DEMO{i + 1:02d}',
                    user=cust,
                    shipping_full_name=f'{cust.first_name} {cust.last_name}',
                    shipping_phone='9820112233',
                    shipping_address_line1='402, Sapphire Heights, MG Road',
                    shipping_city='Bengaluru',
                    shipping_state='Karnataka',
                    shipping_postal_code='560038',
                    shipping_country='India',
                    status=st,
                    payment_method=method,
                    payment_status=pstatus,
                    subtotal=subtotal,
                    product_discount=mrp_total - subtotal,
                    coupon_discount=Decimal('0.00'),
                    delivery_charge=delivery,
                    final_total=final_total,
                    confirmed_at=created_dt,
                    processing_at=created_dt + timedelta(hours=4) if st in ('processing', 'shipped', 'out_for_delivery', 'delivered') else None,
                    shipped_at=created_dt + timedelta(days=1) if st in ('shipped', 'out_for_delivery', 'delivered') else None,
                    out_for_delivery_at=created_dt + timedelta(days=2) if st in ('out_for_delivery', 'delivered') else None,
                    delivered_at=created_dt + timedelta(days=3) if st == 'delivered' else None,
                )
                Order.objects.filter(pk=order.pk).update(created_at=created_dt)
                for pr in chosen:
                    first_img = pr.images.filter(is_primary=True).first()
                    OrderItem.objects.create(
                        order=order,
                        product=pr,
                        product_name=pr.name,
                        product_code=pr.product_code,
                        product_image=first_img.image.url if first_img and first_img.image else '',
                        brand_name=pr.brand.name,
                        unit_original_price=pr.original_price,
                        unit_price=pr.selling_price,
                        quantity=1,
                        selected_size=pr.available_sizes[0] if pr.available_sizes else '',
                        selected_color=pr.available_colors[0] if pr.available_colors else '',
                        line_total=pr.selling_price,
                    )
                Payment.objects.create(
                    order=order,
                    user=cust,
                    method=method,
                    amount=final_total,
                    status=pstatus,
                    transaction_id=Payment.generate_transaction_id(method),
                    card_last4='4242' if method == 'card' else '',
                    card_brand='Visa' if method == 'card' else '',
                    upi_id_masked='ra**l@okaxis' if method == 'upi' else '',
                    paid_at=created_dt if pstatus == 'paid' else None,
                )

        # 7. Wishlist items for demo customer
        for p in seeded_products[:3]:
            Wishlist.objects.get_or_create(user=rahul, product=p)

        self.stdout.write(self.style.SUCCESS(
            f'Seeded {Category.objects.count()} categories, {Brand.objects.count()} brands, '
            f'{Product.objects.count()} products, {Coupon.objects.count()} coupons, '
            f'{Order.objects.count()} orders successfully!'
        ))
        self.stdout.write('Demo Admin:    admin@jassushop.com / Admin@12345')
        self.stdout.write('Demo Customer: rahul@jassushop.com / Customer@123')
