import { DataTypes, Op } from 'sequelize';
import sequelize from '../database';
import { ORDER_DETAIL_COLUMNS, PROFILE_COLUMNS } from '../lib/shared/address';
import { hashPassword } from '../lib/adminPassword';
import { DEFAULT_ADMIN_PASSWORD } from '../lib/shared/production-secrets';
import AdminUser from '../models/AdminUser';
import Collection from '../models/Collection';
import HelpTip from '../models/HelpTip';
import Page from '../models/Page';
import Currency from '../models/Currency';
import Product from '../models/Product';
import ProductCollection from '../models/ProductCollection';
import ProductImage from '../models/ProductImage';
import ShippingRate from '../models/ShippingRate';
import SiteSetting from '../models/SiteSetting';
import Variant from '../models/Variant';
import {
  EGG_PRODUCT_ID,
  FEATURE_PRODUCT_IDS,
  migrateCageBodyHtml,
  migrateEggBodyHtml,
  PRODUCT_HANDLE_RENAMES_BY_ID,
  stripCageDesignerNames,
  stripEggDesignerNames,
  TABLE_LAMP_COLLECTION_ID,
  UNFEATURE_PRODUCT_IDS,
} from '../lib/shared/productCatalogMigration';
import {
  FURNITURE_CHILD_SPECS,
  FURNITURE_PARENT_HANDLE,
  FURNITURE_PARENT_TITLE,
  LIGHTING_CHILD_HANDLES,
  LIGHTING_PARENT_HANDLE,
  LIGHTING_PARENT_TITLE,
} from '../lib/shared/collectionHierarchy';
import { migratePrivacyPolicyHtml, migrateRefundPolicyHtml, replaceLegacyContactEmail } from '../lib/shared/policyContentMigration';
import { migrateTermsPolicyHtml } from '../lib/shared/termsPolicy';
import {
  HOME_DESCRIPTION_FALLBACK,
  HOME_TITLE_FALLBACK,
  isGenericHomeSeoDescription,
} from '../lib/shared/home-seo';
import { nextProductImageSrc, renameProductUploadIfPresent } from '../lib/shared/productImageMigration';
import { stripTrailingSpecListStyle } from '../lib/shared/spec-list-style';

const HELP_TIPS: Array<{ helpKey: string; title: string; body: string }> = [
  { helpKey: 'nav.menu', title: 'Menu', body: 'Open the site menu.' },
  { helpKey: 'nav.home', title: 'Home', body: 'Open the LUUX homepage.' },
  { helpKey: 'nav.shop', title: 'Collections', body: 'Browse lighting collections.' },
  { helpKey: 'nav.shop_all', title: 'All products', body: 'Show every lamp.' },
  { helpKey: 'nav.about', title: 'About us', body: 'Read about LUUX.' },
  { helpKey: 'nav.contact', title: 'Contact us', body: 'Send a question or find our email and phone.' },
  { helpKey: 'nav.search', title: 'Search', body: 'Search products by name.' },
  { helpKey: 'nav.account', title: 'Account', body: 'Sign in to see your orders.' },
  { helpKey: 'nav.cart', title: 'Cart', body: 'Open your shopping cart.' },
  { helpKey: 'nav.logo', title: 'LUUX', body: 'Return to the homepage.' },
  { helpKey: 'nav.currency', title: 'Currency', body: 'Show shop prices in another currency. Card payment is still collected in Hong Kong dollars.' },
  { helpKey: 'home.shop_now', title: 'Shop now', body: 'Open the shop and browse lamps.' },
  { helpKey: 'home.learn_more', title: 'Learn more', body: 'Read the About us page.' },
  { helpKey: 'home.newsletter', title: 'Sign up', body: 'Join the LUUX email list.' },
  { helpKey: 'footer.facebook', title: 'Facebook', body: 'Open the LUUX Facebook page.' },
  { helpKey: 'footer.instagram', title: 'Instagram', body: 'Open the LUUX Instagram profile.' },
  { helpKey: 'footer.threads', title: 'Threads', body: 'Open the LUUX Threads profile.' },
  { helpKey: 'footer.pinterest', title: 'Pinterest', body: 'Open the LUUX Pinterest profile.' },
  { helpKey: 'product.add_to_cart', title: 'Add to cart', body: 'Add this lamp and the selected options to your cart.' },
  { helpKey: 'dialog.close', title: 'Close', body: 'Close this window without adding the lamp.' },
  { helpKey: 'notice.checkout', title: 'Checkout', body: 'Go to checkout to pay for the items just added.' },
  { helpKey: 'product.choose', title: 'Choose', body: 'Open this product and pick a finish or size.' },
  { helpKey: 'product.gallery.prev', title: 'Previous photo', body: 'Show the previous product photo.' },
  { helpKey: 'product.gallery.next', title: 'Next photo', body: 'Show the next product photo.' },
  { helpKey: 'product.gallery.thumb', title: 'Photo', body: 'Show this product photo.' },
  { helpKey: 'cart.checkout', title: 'Checkout', body: 'Enter your email, contact number, and addresses, then pay with Stripe.' },
  { helpKey: 'cart.update', title: 'Update cart', body: 'Change the quantity in your cart.' },
  { helpKey: 'cart.remove', title: 'Remove', body: 'Take this item out of your cart.' },
  { helpKey: 'checkout.pay', title: 'Pay with Stripe', body: 'Continue to Stripe after your email, contact number, and invoice address are filled in. Company is optional. Add a shipping address when it is not the same as the invoice. Card details stay on Stripe.' },
  { helpKey: 'checkout.same_address', title: 'Same address', body: 'Deliver to the invoice address. Uncheck this to enter a different shipping address before payment.' },
  { helpKey: 'checkout.view_order', title: 'View order', body: 'Open this order in your account.' },
  { helpKey: 'account.login', title: 'Sign in', body: 'Sign in to see past orders. A staff email and password open the admin area.' },
  { helpKey: 'account.signup', title: 'Sign up', body: 'Open the form to create an account.' },
  { helpKey: 'account.google', title: 'Google', body: 'Sign in with Google.' },
  { helpKey: 'account.facebook', title: 'Facebook', body: 'Sign in with Facebook.' },
  { helpKey: 'account.have_account', title: 'Already have an account?', body: 'Return to the sign-in form.' },
  { helpKey: 'account.register', title: 'Create account', body: 'Create an account with your name, email, contact number, and invoice address. Company, apartment, region, and postal code are optional. Shipping uses the invoice address unless you enter a different one.' },
  { helpKey: 'account.logout', title: 'Log out', body: 'End your customer session.' },
  { helpKey: 'account.save', title: 'Save details', body: 'Save your name, phone, invoice address, and shipping address.' },
  { helpKey: 'account.same_address', title: 'Same address', body: 'Use the invoice address for delivery. Uncheck this to save a different shipping address.' },
  { helpKey: 'account.order.open', title: 'Open order', body: 'Open this order, including items, addresses, and tracking.' },
  { helpKey: 'account.track', title: 'Find order', body: 'Find an order with its number and the email used at checkout.' },
  { helpKey: 'account.tracking', title: 'Track shipment', body: 'Open the carrier tracking page for this shipment.' },
  { helpKey: 'contact.send', title: 'Send', body: 'Send this message to LUUX.' },
  { helpKey: 'search.submit', title: 'Search', body: 'Find products matching these words.' },
  { helpKey: 'admin.logout', title: 'Log out', body: 'End the staff session.' },
  { helpKey: 'admin.nav.back', title: 'Back', body: 'Return to the previous admin page.' },
  { helpKey: 'admin.nav.dashboard', title: 'Dashboard', body: 'Open the staff home.' },
  { helpKey: 'admin.nav.products', title: 'Products', body: 'Edit lamps, variants, prices, and photos.' },
  { helpKey: 'admin.nav.collections', title: 'Collections', body: 'Edit shop groups such as Pendant and Wall.' },
  { helpKey: 'admin.nav.pages', title: 'Pages', body: 'Edit About, Contact, and policy text.' },
  { helpKey: 'admin.nav.settings', title: 'Settings', body: 'Edit homepage copy, contact details, and featured products.' },
  { helpKey: 'admin.nav.integrations', title: 'Integrations', body: 'Save the AI API, Stripe payment details, and social posting tokens.' },
  { helpKey: 'admin.nav.marketing', title: 'Marketing', body: 'Read shop traffic and draft posts. Nothing is published until you confirm.' },
  { helpKey: 'admin.nav.shipping', title: 'Shipping', body: 'Add, edit, or remove flat shipping rates.' },
  { helpKey: 'admin.nav.orders', title: 'Orders', body: 'See paid Stripe orders and mark them fulfilled.' },
  { helpKey: 'admin.nav.inquiries', title: 'Messages', body: 'Read contact-form notes and mail from the inbox.' },
  { helpKey: 'admin.product.save', title: 'Save product', body: 'Save this product, its variants, and photos.' },
  { helpKey: 'admin.product.new', title: 'Add product', body: 'Create a new lamp.' },
  { helpKey: 'admin.product.delete', title: 'Delete product', body: 'Remove this lamp from the shop.' },
  { helpKey: 'admin.product.paytest', title: 'Pay US$1 test', body: 'Open a Stripe card payment for this hidden product. The shop does not list it. The charge is about US$1 in Hong Kong dollars, with no shipping.' },
  { helpKey: 'admin.product.edit', title: 'Edit', body: 'Open this product in the editor.' },
  { helpKey: 'admin.product.sort_title', title: 'Sort by name', body: 'Sort the product list by lamp name. Click again to reverse the order.' },
  { helpKey: 'admin.product.sort_price', title: 'Sort by price', body: 'Sort the product list by price. Click again to reverse the order.' },
  { helpKey: 'admin.product.sort_variants', title: 'Sort by variants', body: 'Sort the product list by the number of variants. Click again to reverse the order.' },
  { helpKey: 'admin.product.sort_featured', title: 'Sort by featured', body: 'Sort the product list by featured lamps. The first click puts featured lamps first. Click again to reverse the order.' },
  { helpKey: 'admin.product.featured', title: 'Featured on home', body: 'Show or hide this lamp in Featured products on the homepage. The same switch is on each row of the product list.' },
  { helpKey: 'admin.product.filter_collection', title: 'Collection', body: 'Show lamps in the chosen collection, grouped under Lighting and Furniture. Pick a subcategory for an exact match. Pick Lighting or Furniture to include every lamp in that group and its subcategories. All collections shows every lamp.' },
  { helpKey: 'admin.product.search', title: 'Search products', body: 'Find a lamp by name.' },
  { helpKey: 'admin.product.import', title: 'Read product', body: 'Read a product link and fill the title, details, variants, and photos. Nothing is saved until you save the product.' },
  { helpKey: 'admin.product.vendor', title: 'Company', body: 'Supplier company name stored on this lamp.' },
  { helpKey: 'admin.product.vendor_url', title: 'Link', body: 'Supplier page for this lamp. It is kept in the admin editor and is not published on the shop.' },
  { helpKey: 'admin.product.vendor_contact', title: 'Contacts', body: 'Supplier phone, email, and a person. These stay in the admin editor and are not published on the shop.' },
  { helpKey: 'admin.html.display', title: 'Display', body: 'Switch this field between the HTML source and the rendered page.' },
  { helpKey: 'admin.image.drop', title: 'Drop photos', body: 'Drop image files here to add them to this lamp.' },
  { helpKey: 'admin.image.delete', title: 'Delete photo', body: 'Remove this photo from the lamp.' },
  { helpKey: 'admin.image.edit', title: 'Edit photo', body: 'Open this photo in the AI editor.' },
  { helpKey: 'admin.image.main', title: 'Main photo', body: 'Use this photo on the shop, the product list, and as the first gallery photo.' },
  { helpKey: 'admin.image.option', title: 'Photo option', body: 'Mark the option values this photo shows. A value used by another photo cannot be selected here.' },
  { helpKey: 'admin.image.ai_send', title: 'Send', body: 'Ask the AI to change this photo.' },
  { helpKey: 'admin.image.ai_apply', title: 'Apply', body: 'Replace this photo with the edited one.' },
  { helpKey: 'admin.image.ai_cancel', title: 'Cancel', body: 'Close the photo editor without replacing the photo.' },
  { helpKey: 'admin.image.ai_reset', title: 'Reset', body: 'Restore the original photo in this editor.' },
  { helpKey: 'admin.image.ai_upscale', title: 'Increase resolution', body: 'Ask the AI to sharpen this photo without changing the lamp.' },
  { helpKey: 'admin.image.ai_reference', title: 'Photo for reference only', body: 'Add or remove a reference bar under this photo.' },
  { helpKey: 'admin.option.add', title: 'Add option', body: 'Add a choice such as size or finish. Separate values with commas.' },
  { helpKey: 'admin.option.delete', title: 'Delete option', body: 'Remove this option. Save the product to keep the change.' },
  { helpKey: 'admin.variant.add', title: 'Add variant', body: 'Add another size, colour, or finish.' },
  { helpKey: 'admin.variant.delete', title: 'Delete variant', body: 'Remove this variant. Save the product to keep the change.' },
  { helpKey: 'admin.variant.generate', title: 'Generate variants', body: 'Create one variant for every combination of the first three options. A matching row keeps its price, SKU, and stock.' },
  { helpKey: 'admin.image.upload', title: 'Upload photo', body: 'Add a product photo from your computer.' },
  { helpKey: 'admin.collection.edit', title: 'Edit', body: 'Open or close this collection’s title, handle, and description.' },
  { helpKey: 'admin.collection.save', title: 'Save collection', body: 'Save this collection.' },
  { helpKey: 'admin.collection.create', title: 'Add collection', body: 'Create a new shop collection. Choose a top-level parent when you want a subcategory.' },
  { helpKey: 'admin.collection.parent', title: 'Parent collection', body: 'Top-level only. Subcategories sit under LIGHTING or another parent, not under another child.' },
  { helpKey: 'admin.page.edit', title: 'Edit', body: 'Open or close this page’s title and body.' },
  { helpKey: 'admin.page.body_view', title: 'Display', body: 'Switch the body between the HTML source and the page display.' },
  { helpKey: 'admin.page.save', title: 'Save page', body: 'Save this page text.' },
  { helpKey: 'admin.settings.save', title: 'Save settings', body: 'Save homepage, contact details, email, and the cookie notice.' },
  { helpKey: 'admin.settings.threads', title: 'Threads', body: 'Public Threads profile shown in the shop footer.' },
  { helpKey: 'admin.settings.pinterest', title: 'Pinterest', body: 'Public Pinterest profile shown in the shop footer.' },
  { helpKey: 'admin.settings.smtp_password', title: 'SMTP password', body: 'Password for outgoing mail. Leave blank to keep the saved password.' },
  { helpKey: 'admin.settings.imap_password', title: 'IMAP password', body: 'Password for the inbox. Leave blank to keep the saved password.' },
  { helpKey: 'admin.settings.smtp_secure', title: 'SMTP SSL', body: 'Turn this on for port 465. Leave it off for port 587.' },
  { helpKey: 'admin.settings.imap_secure', title: 'IMAP SSL', body: 'Turn this on for port 993. Leave it off for port 143.' },
  { helpKey: 'admin.settings.mail_api_token', title: 'Agentic Mail API token', body: 'Paste the token from Hostinger, Agentic mail, API access. Leave blank to keep the saved token.' },
  { helpKey: 'admin.settings.mail_api_check', title: 'Check API', body: 'Confirm this token can reach the shop mailbox.' },
  { helpKey: 'admin.messages.sync', title: 'Check mailbox', body: 'Read recent mail again. Opening Messages lists saved messages right away and checks the inbox in the background.' },
  { helpKey: 'admin.messages.attachment', title: 'Attachment', body: 'Download this file from the message.' },
  { helpKey: 'admin.messages.filter_all', title: 'All messages', body: 'Show contact-form notes, email, and live chat together.' },
  { helpKey: 'admin.messages.filter_contact', title: 'Contact form', body: 'Show notes sent from the contact page.' },
  { helpKey: 'admin.messages.filter_email', title: 'Email', body: 'Show mail read from the inbox.' },
  { helpKey: 'admin.messages.open', title: 'Open message', body: 'Read this message and its replies.' },
  { helpKey: 'admin.messages.icon_email', title: 'Email', body: 'This row is an email. When uses the date written on the message.' },
  { helpKey: 'admin.messages.icon_contact', title: 'Contact form', body: 'This row is a note sent from the contact page.' },
  { helpKey: 'admin.messages.icon_chat', title: 'Chat', body: 'This row is a live chat with a shop visitor.' },
  { helpKey: 'admin.messages.filter_chat', title: 'Chat', body: 'Show live chats from the shop.' },
  { helpKey: 'admin.messages.draft', title: 'Draft reply', body: 'Ask the AI to fill a reply. Nothing is sent until you choose Send reply.' },
  { helpKey: 'admin.settings.mail_webhook', title: 'Mail webhook secret', body: 'Secret from Hostinger for new-mail notifications. Leave blank to keep the saved secret.' },
  { helpKey: 'shop.chat.open', title: 'Chat', body: 'Open a chat with the shop.' },
  { helpKey: 'shop.chat.send', title: 'Send', body: 'Send this message to the shop.' },
  { helpKey: 'shop.chat.handoff', title: 'Ask a person', body: 'Stop automatic replies and leave this chat for the shop.' },
  { helpKey: 'admin.messages.close', title: 'Close', body: 'Close this message.' },
  { helpKey: 'admin.messages.reply', title: 'Send reply', body: 'Send this reply. Mail goes out when the message has an address. A chat with no address stays in the thread.' },
  { helpKey: 'admin.messages.delete', title: 'Delete message', body: 'Remove this message and its replies.' },
  { helpKey: 'admin.integrations.save', title: 'Save integrations', body: 'Save the AI API, Stripe payment details, and social posting tokens.' },
  { helpKey: 'admin.integrations.pinterest_board', title: 'Pinterest board id', body: 'The board id from GET https://api.pinterest.com/v5/boards. It is the long number on the board, not the name in the board URL.' },
  { helpKey: 'admin.integrations.pinterest_token', title: 'Pinterest token', body: 'Access token from developers.pinterest.com with boards:read and pins:write. Leave blank to keep the saved token.' },
  { helpKey: 'admin.integrations.marketing_key', title: 'Marketing key', body: 'Create a key an outside marketer sends as Bearer. It can read traffic, draft from shop data, edit a draft, and publish to the saved Facebook, Instagram, Threads, and Pinterest tokens. The full key is shown once.' },
  { helpKey: 'admin.marketing.range', title: 'Time range', body: 'Choose 7 days, 30 days, 90 days, or 12 months for the visitors chart. The chart counts browsers only. AI crawlers and web scrapers are left out because they do not place orders. Twelve months adds each day into its month.' },
  { helpKey: 'admin.marketing.funnel_range', title: 'Funnel range', body: 'Choose 7 days, 30 days, 90 days, or 12 months for the funnel.' },
  { helpKey: 'admin.marketing.copy_link', title: 'Copy tracked link', body: 'Copy a destination link for each selected channel, with tracking parameters added.' },
  { helpKey: 'admin.marketing.ask', title: 'Ask AI', body: 'Read the last 30 days and draft posts. Nothing is published yet.' },
  { helpKey: 'admin.marketing.save', title: 'Save draft', body: 'Keep this caption, image, link, and channels.' },
  { helpKey: 'admin.marketing.confirm', title: 'Confirm and post', body: 'Publish this draft to the selected channels.' },
  { helpKey: 'admin.marketing.export', title: 'Export JSON', body: 'Download this campaign document for another app.' },
  { helpKey: 'admin.marketing.spend_add', title: 'Add spend', body: 'Save a marketing or content spend row in HKD for the ROI report.' },
  { helpKey: 'admin.marketing.spend_delete', title: 'Delete spend', body: 'Remove this spend row from the ROI report.' },
  { helpKey: 'admin.shipping.add', title: 'Add option', body: 'Add a shipping option. Set the name, amount, and countries, then save it.' },
  { helpKey: 'admin.shipping.delete', title: 'Delete option', body: 'Remove this shipping option from checkout.' },
  { helpKey: 'admin.shipping.countries', title: 'Countries', body: 'Use * for every country, or country codes such as HK.' },
  { helpKey: 'admin.shipping.save', title: 'Save rates', body: 'Save this option’s name, amount, and countries.' },
  { helpKey: 'admin.order.open', title: 'Open order', body: 'Show this order’s items, totals, contact number, invoice address, and shipping address.' },
  { helpKey: 'admin.order.close', title: 'Close', body: 'Close the order details.' },
  { helpKey: 'admin.order.fulfill', title: 'Mark fulfilled', body: 'Mark this paid order as shipped. Enter the carrier and tracking number. A tracking link is optional.' },
  { helpKey: 'admin.order.tracking', title: 'Save tracking', body: 'Save a corrected carrier, tracking number, or link on this shipped order.' },
  { helpKey: 'admin.order.cancel', title: 'Cancel order', body: 'Cancel this order. Stripe refunds are done in the Stripe dashboard.' },
  { helpKey: 'admin.confirm.cancel', title: 'Cancel', body: 'Close this confirmation.' },
  { helpKey: 'admin.confirm.delete', title: 'Delete', body: 'Permanently delete this record.' },
  { helpKey: 'cookies.allow', title: 'Allow', body: 'Allow cookies and remember this network.' },
  { helpKey: 'cookies.reject', title: 'Reject', body: 'Keep only the login cookie and the cart stored in this browser.' },
  { helpKey: 'cookies.settings', title: 'Cookie settings', body: 'See which cookies this shop uses.' },
  { helpKey: 'cookies.necessary', title: 'Strictly necessary', body: 'The login cookie and cart storage stay on so you can shop.' },
  { helpKey: 'cookies.save', title: 'Save', body: 'Save necessary cookies only and remember this network.' },
  { helpKey: 'cookies.policy', title: 'Cookie policy', body: 'Read how LUUX uses cookies.' },
];

export async function upsertHelpTips(): Promise<void> {
  for (const tip of HELP_TIPS) {
    const existing = await HelpTip.findOne({ where: { helpKey: tip.helpKey } });
    if (existing) {
      existing.title = tip.title;
      existing.body = tip.body;
      await existing.save();
    } else {
      await HelpTip.create(tip);
    }
  }
  await HelpTip.destroy({ where: { helpKey: 'admin.login' } });
}

export async function ensureDefaultAdmin(): Promise<void> {
  const count = await AdminUser.count();
  if (count > 0) return;
  const email = String(process.env.ADMIN_EMAIL || 'hello@luuxmart.com').trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD);
  await AdminUser.create({
    username: 'admin',
    email,
    password_hash: hashPassword(password),
    role: 'admin',
    active: true,
    session_epoch: 0,
  });
}

const ENGLISH_COPY = {
  slogan: 'Shop our latest arrivals.',
  hero_heading: 'Illuminate your space',
  hero_subheading: 'Embrace elegance through modern lighting design.',
  hero_cta_label: 'Shop now',
  featured_heading: 'Featured products',
  story_body: 'We believe in creating luminous atmospheres through thoughtfully designed lighting solutions.',
  shop_heading: 'Our shop',
  shop_body:
    'With a keen eye for contemporary design, our store offers pendant, wall, table, floor, and ceiling lamps for living spaces. We embrace innovative craftsmanship that marries artistry with function.',
  sanctuary_heading:
    'Transform your home into a sanctuary of light and shadow. Experience the subtle interplay of form and function.',
  newsletter_heading: 'Join our community',
  newsletter_body: 'Subscribe for exclusive insights and design tips.',
  logo_icon: '/images/luux-mark.jpg',
};

const PREVIOUS_ZH: Record<keyof typeof ENGLISH_COPY, string> = {
  slogan: '瀏覽我們的最新到貨商品。',
  hero_heading: '照亮你的空間',
  hero_subheading: '透過現代照明設計展現優雅氣質。',
  hero_cta_label: '立即購買',
  featured_heading: '特色產品',
  story_body: '我們相信，精心設計的照明方案能夠營造出明亮溫馨的氛圍。',
  shop_heading: '我們的店鋪',
  shop_body:
    '我們以敏銳的現代設計眼光，專注於透過現代壁燈點亮生活空間。我們秉承創新工藝，將藝術性與實用功能完美融合。',
  sanctuary_heading: '將您的家變成光影交錯的聖地。體驗形式與功能之間的微妙相互作用。',
  newsletter_heading: '加入我們的社區',
  newsletter_body: '訂閱即可獲得獨家見解和設計技巧。',
  logo_icon: '/images/luux-mark.svg',
};

const HEADER_LOGO = '/images/luux-logo.jpg';

const STALE_FEATURED_PRODUCT_HANDLE =
  'led-pendant-lights-chandelier-mirror-lamp-home-kitchen-island-dining-living-room-bar-cafe-droplight-fxture';
const BOWLING_PIN_SHORT_HANDLE = 'bowling-pin-pendant-lamp';
const BOWLING_PIN_LIVE_HANDLE = 'led-pendant-lights-chandelier-mirror-lamp-home-kitchen-island-dining-living-room';

function parseFeaturedHandles(raw: string): string[] {
  try {
    const value = JSON.parse(raw || '[]');
    return Array.isArray(value) ? value.map((item) => String(item)) : [];
  } catch {
    return [];
  }
}

function sanitizeSocialUrls(site: SiteSetting): boolean {
  let changed = false;
  if (/^https:\/\/(www\.)?threads\.net\/?$/i.test(site.threads_url || '')) {
    site.threads_url = '';
    changed = true;
  }
  if (/^https:\/\/(www\.)?pinterest\.com\/?$/i.test(site.pinterest_url || '')) {
    site.pinterest_url = '';
    changed = true;
  }
  if (/^https:\/\/(www\.)?instagram\.com\/?$/i.test(site.instagram_url || '')) {
    site.instagram_url = 'https://www.instagram.com/luuxlighting/';
    changed = true;
  }
  return changed;
}

const PREVIOUS_COOKIE_NOTICE =
  'We use a login cookie and keep your cart in this browser. We do not use advertising cookies. Allow or Reject is remembered for this network.';

export const DEFAULT_COOKIE_NOTICE =
  'We use a login cookie and keep your cart in this browser. A campaign link is remembered for 30 days so an order can be tied to that post. We do not use advertising cookies. Allow or Reject is remembered for this network.';

const PREVIOUS_COOKIE_POLICY = 'LUUX does not use advertising or analytics cookies.';
const NEXT_COOKIE_POLICY =
  'LUUX does not use advertising cookies or third-party tracking pixels. A first-party cookie and this browser remember the campaign parameters on a link you opened, for 30 days, so a paid order can be tied to that post. That store does not hold a name, email, phone, address, or IP address.';

async function ensureHeaderLogoColumn(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('site_settings').catch(() => null);
  if (!table || table.logo) return;
  await queryInterface.addColumn('site_settings', 'logo', {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: HEADER_LOGO,
  });
}

export async function ensureProductImageOptionTags(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('product_images').catch(() => null);
  if (!table || table.option_tags) return;
  await queryInterface.addColumn('product_images', 'option_tags', {
    type: DataTypes.TEXT,
    allowNull: true,
  });
}

export async function ensureProductVendorColumns(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('products').catch(() => null);
  if (!table) return;
  if (!table.vendor_url) {
    await queryInterface.addColumn('products', 'vendor_url', {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: '',
    });
  }
  if (!table.vendor_contact) {
    await queryInterface.addColumn('products', 'vendor_contact', {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: '',
    });
  }
}

export async function ensureTrafficColumns(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('page_views').catch(() => null);
  if (!table) return;
  if (!table.seconds) {
    await queryInterface.addColumn('page_views', 'seconds', {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
  }
  if (!table.stays) {
    await queryInterface.addColumn('page_views', 'stays', {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
  }
}

const ORDER_INVOICE_COLUMNS = [
  'invoice_name',
  'invoice_line1',
  'invoice_line2',
  'invoice_city',
  'invoice_region',
  'invoice_postal',
  'invoice_country',
  'shipping_same',
];

const ORDER_ATTRIBUTION_COLUMNS = [
  'attr_source',
  'attr_medium',
  'attr_campaign',
  'attr_content',
  'attr_term',
  'attr_channel',
  'attr_landing_path',
  'attr_first_touch_at',
  'attr_last_touch_at',
  'attr_purchased',
];

export async function ensureOrderAttributionColumns(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('orders').catch(() => null);
  if (!table) return;
  for (const name of ORDER_ATTRIBUTION_COLUMNS) {
    if (table[name]) continue;
    await queryInterface.addColumn('orders', name, {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: '',
    });
  }
  if (!table.attr_campaign_id) {
    await queryInterface.addColumn('orders', 'attr_campaign_id', {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    });
  }
}

export async function ensureOrderNoticeColumn(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('orders').catch(() => null);
  if (!table || table.staff_notice) return;
  await queryInterface.addColumn('orders', 'staff_notice', {
    type: DataTypes.STRING,
    allowNull: false,
    defaultValue: '',
  });
}

export async function ensureOrderInvoiceColumns(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('orders').catch(() => null);
  if (!table) return;
  for (const name of [...ORDER_INVOICE_COLUMNS, ...ORDER_DETAIL_COLUMNS]) {
    if (table[name]) continue;
    await queryInterface.addColumn('orders', name, {
      type: name === 'tracking_url' ? DataTypes.TEXT : DataTypes.STRING,
      allowNull: false,
      defaultValue: name === 'shipping_same' ? '0' : '',
    });
  }
}

export async function ensureCustomerProfileColumns(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('customers').catch(() => null);
  if (!table) return;
  for (const name of PROFILE_COLUMNS) {
    if (table[name]) continue;
    await queryInterface.addColumn('customers', name, {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: name === 'shipping_same' ? '1' : '',
    });
  }
}

export async function ensureCustomerOAuthColumns(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('customers').catch(() => null);
  if (!table) return;
  if (!table.google_sub) {
    await queryInterface.addColumn('customers', 'google_sub', {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: '',
    });
  }
  if (!table.facebook_id) {
    await queryInterface.addColumn('customers', 'facebook_id', {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: '',
    });
  }
}

const INTEGRATION_COLUMNS: Array<{ name: string; type: typeof DataTypes.STRING | typeof DataTypes.TEXT }> = [
  { name: 'ai_base_url', type: DataTypes.STRING },
  { name: 'ai_api_key', type: DataTypes.TEXT },
  { name: 'ai_model', type: DataTypes.STRING },
  { name: 'stripe_secret_key', type: DataTypes.TEXT },
  { name: 'stripe_publishable_key', type: DataTypes.STRING },
  { name: 'stripe_webhook_secret', type: DataTypes.TEXT },
  { name: 'marketing_api_key', type: DataTypes.TEXT },
  { name: 'facebook_page_id', type: DataTypes.STRING },
  { name: 'facebook_page_token', type: DataTypes.TEXT },
  { name: 'instagram_account_id', type: DataTypes.STRING },
  { name: 'instagram_token', type: DataTypes.TEXT },
  { name: 'threads_user_id', type: DataTypes.STRING },
  { name: 'threads_token', type: DataTypes.TEXT },
  { name: 'pinterest_board_id', type: DataTypes.STRING },
  { name: 'pinterest_token', type: DataTypes.TEXT },
];

const MAIL_COLUMNS: Array<{ name: string; type: typeof DataTypes.STRING | typeof DataTypes.TEXT; defaultValue: string }> = [
  { name: 'mail_smtp_host', type: DataTypes.STRING, defaultValue: '' },
  { name: 'mail_smtp_port', type: DataTypes.STRING, defaultValue: '587' },
  { name: 'mail_smtp_secure', type: DataTypes.STRING, defaultValue: '0' },
  { name: 'mail_smtp_user', type: DataTypes.STRING, defaultValue: '' },
  { name: 'mail_smtp_password', type: DataTypes.TEXT, defaultValue: '' },
  { name: 'mail_from_name', type: DataTypes.STRING, defaultValue: '' },
  { name: 'mail_from_email', type: DataTypes.STRING, defaultValue: '' },
  { name: 'mail_imap_host', type: DataTypes.STRING, defaultValue: '' },
  { name: 'mail_imap_port', type: DataTypes.STRING, defaultValue: '993' },
  { name: 'mail_imap_secure', type: DataTypes.STRING, defaultValue: '1' },
  { name: 'mail_imap_user', type: DataTypes.STRING, defaultValue: '' },
  { name: 'mail_imap_password', type: DataTypes.TEXT, defaultValue: '' },
  { name: 'mail_api_token', type: DataTypes.TEXT, defaultValue: '' },
  { name: 'mail_webhook_secret', type: DataTypes.TEXT, defaultValue: '' },
];

async function ensureMailboxMessageColumns(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('mailbox_messages').catch(() => null);
  if (!table) return;
  if (!table.remote_uid) {
    await queryInterface.addColumn('mailbox_messages', 'remote_uid', { type: DataTypes.INTEGER, allowNull: true });
  }
  if (!table.remote_folder) {
    await queryInterface.addColumn('mailbox_messages', 'remote_folder', {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: '',
    });
  }
  if (!table.chat_token) {
    await queryInterface.addColumn('mailbox_messages', 'chat_token', {
      type: DataTypes.STRING,
      allowNull: false,
      defaultValue: '',
    });
  }
  if (!table.handed_off) {
    await queryInterface.addColumn('mailbox_messages', 'handed_off', {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
  }
  if (!table.body_html) {
    await queryInterface.addColumn('mailbox_messages', 'body_html', { type: DataTypes.TEXT, allowNull: true });
  }
  if (!table.attachments) {
    await queryInterface.addColumn('mailbox_messages', 'attachments', { type: DataTypes.TEXT, allowNull: true });
  }
}

async function ensureMailColumns(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('site_settings').catch(() => null);
  if (!table) return;
  for (const column of MAIL_COLUMNS) {
    if (table[column.name]) continue;
    await queryInterface.addColumn('site_settings', column.name, {
      type: column.type,
      allowNull: false,
      defaultValue: column.defaultValue,
    });
  }
}

async function ensureIntegrationColumns(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('site_settings').catch(() => null);
  if (!table) return;
  for (const column of INTEGRATION_COLUMNS) {
    if (table[column.name]) continue;
    await queryInterface.addColumn('site_settings', column.name, {
      type: column.type,
      allowNull: false,
      defaultValue: '',
    });
  }
}

async function ensureCookieNoticeColumn(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('site_settings').catch(() => null);
  if (!table || table.cookie_notice) return;
  await queryInterface.addColumn('site_settings', 'cookie_notice', {
    type: DataTypes.TEXT,
    allowNull: false,
    defaultValue: DEFAULT_COOKIE_NOTICE,
  });
}

function applyEnglishCopy(site: SiteSetting): boolean {
  let changed = false;
  if (!site.logo) {
    site.logo = HEADER_LOGO;
    changed = true;
  }
  (Object.keys(ENGLISH_COPY) as Array<keyof typeof ENGLISH_COPY>).forEach((key) => {
    const current = String(site[key] ?? '');
    if (current === PREVIOUS_ZH[key] || (key === 'slogan' && !current) || (key === 'logo_icon' && (current === '/images/luux-mark.svg' || current === '/images/luux-logo.jpg'))) {
      site[key] = ENGLISH_COPY[key];
      changed = true;
    }
  });
  if (!site.hero_image) {
    site.hero_image = '/uploads/site/hero.jpg';
    changed = true;
  }
  if (site.seo_description.startsWith('現代')) {
    site.seo_description = 'Modern lighting for living spaces. Pendant, wall, table, floor, and ceiling lamps.';
    changed = true;
  }
  if (isGenericHomeSeoDescription(site.seo_description)) {
    site.seo_description = HOME_DESCRIPTION_FALLBACK;
    changed = true;
  }
  if (
    site.seo_description.trim() ===
    'Replica modern lighting from a Hong Kong retailer — pendant, wall, table, floor, and ceiling lamps.'
  ) {
    site.seo_description = HOME_DESCRIPTION_FALLBACK;
    changed = true;
  }
  const title = String(site.seo_title || '').trim();
  if (!title || title === 'LUUX') {
    site.seo_title = HOME_TITLE_FALLBACK;
    changed = true;
  }
  if (site.shop_body.includes('modern wall lamps') && site.shop_body.includes('specializes')) {
    site.shop_body = ENGLISH_COPY.shop_body;
    changed = true;
  }
  return changed;
}

async function ensureFeaturedHandles(site: SiteSetting): Promise<void> {
  const handles = parseFeaturedHandles(site.featured_handles);
  if (!handles.length) return;
  const published = await Product.findAll({ where: { published: true }, attributes: ['handle'] });
  const valid = new Set(published.map((row) => row.handle));
  let next = handles.map((handle) =>
    handle === STALE_FEATURED_PRODUCT_HANDLE || handle === BOWLING_PIN_LIVE_HANDLE ? BOWLING_PIN_SHORT_HANDLE : handle
  );
  next = [...new Set(next)].filter((handle) => valid.has(handle));
  if (JSON.stringify(handles) === JSON.stringify(next)) return;
  site.featured_handles = JSON.stringify(next);
  await site.save();
}

export async function ensureSiteSettings(): Promise<SiteSetting> {
  await ensureHeaderLogoColumn();
  await ensureCookieNoticeColumn();
  await ensureIntegrationColumns();
  await ensureMailColumns();
  await ensureMailboxMessageColumns();
  const existing = await SiteSetting.findByPk(1);
  if (existing) {
    let changed = applyEnglishCopy(existing);
    if (!existing.cookie_notice || existing.cookie_notice === PREVIOUS_COOKIE_NOTICE) {
      existing.cookie_notice = DEFAULT_COOKIE_NOTICE;
      changed = true;
    }
    if (sanitizeSocialUrls(existing)) changed = true;
    if (changed) await existing.save();
    await ensureFeaturedHandles(existing);
    return existing;
  }
  return SiteSetting.create({
    id: 1,
    company_name: 'LUUX',
    logo: HEADER_LOGO,
    ...ENGLISH_COPY,
    hero_image: '/uploads/site/hero.jpg',
    hero_cta_href: '/collections/pendant',
    featured_handles: JSON.stringify([
      'oboe-pendant-lamp',
      'laputa-pendant-lamp',
      'conduit-pendant-lamp',
      BOWLING_PIN_SHORT_HANDLE,
    ]),
    story_heading: '',
    contact_email: 'hello@luuxmart.com',
    contact_phone: '+852 6898 8613',
    contact_address: 'Hong Kong',
    facebook_url: 'https://www.facebook.com/',
    instagram_url: 'https://www.instagram.com/luuxlighting/',
    threads_url: '',
    pinterest_url: '',
    seo_title: 'LUUX',
    seo_description: 'Modern lighting for living spaces. Pendant, wall, table, floor, and ceiling lamps.',
    cookie_notice: DEFAULT_COOKIE_NOTICE,
  });
}

const CURRENCIES: Array<{ code: string; name: string; symbol: string; rate: string; decimals: number; sort_order: number }> = [
  { code: 'HKD', name: 'Hong Kong dollar', symbol: 'HK$', rate: '1', decimals: 2, sort_order: 1 },
  { code: 'USD', name: 'US dollar', symbol: 'US$', rate: '0.1282', decimals: 2, sort_order: 2 },
  { code: 'EUR', name: 'Euro', symbol: '€', rate: '0.1184', decimals: 2, sort_order: 3 },
  { code: 'GBP', name: 'British pound', symbol: '£', rate: '0.0996', decimals: 2, sort_order: 4 },
  { code: 'AUD', name: 'Australian dollar', symbol: 'A$', rate: '0.1955', decimals: 2, sort_order: 5 },
  { code: 'CAD', name: 'Canadian dollar', symbol: 'C$', rate: '0.1788', decimals: 2, sort_order: 6 },
  { code: 'SGD', name: 'Singapore dollar', symbol: 'S$', rate: '0.1675', decimals: 2, sort_order: 7 },
  { code: 'JPY', name: 'Japanese yen', symbol: '¥', rate: '19.45', decimals: 0, sort_order: 8 },
  { code: 'CNY', name: 'Chinese yuan', symbol: 'CN¥', rate: '0.915', decimals: 2, sort_order: 9 },
  { code: 'TWD', name: 'New Taiwan dollar', symbol: 'NT$', rate: '4.12', decimals: 0, sort_order: 10 },
  { code: 'KRW', name: 'South Korean won', symbol: '₩', rate: '178', decimals: 0, sort_order: 11 },
  { code: 'THB', name: 'Thai baht', symbol: '฿', rate: '4.35', decimals: 2, sort_order: 12 },
  { code: 'MYR', name: 'Malaysian ringgit', symbol: 'RM', rate: '0.558', decimals: 2, sort_order: 13 },
  { code: 'NZD', name: 'New Zealand dollar', symbol: 'NZ$', rate: '0.214', decimals: 2, sort_order: 14 },
  { code: 'INR', name: 'Indian rupee', symbol: '₹', rate: '10.75', decimals: 2, sort_order: 15 },
  { code: 'PHP', name: 'Philippine peso', symbol: '₱', rate: '7.35', decimals: 2, sort_order: 16 },
  { code: 'IDR', name: 'Indonesian rupiah', symbol: 'Rp', rate: '2040', decimals: 0, sort_order: 17 },
  { code: 'VND', name: 'Vietnamese dong', symbol: '₫', rate: '3260', decimals: 0, sort_order: 18 },
];

export async function ensureCurrencies(): Promise<void> {
  for (const row of CURRENCIES) {
    const existing = await Currency.findByPk(row.code);
    if (existing) {
      existing.name = row.name;
      existing.symbol = row.symbol;
      existing.rate = row.rate;
      existing.decimals = row.decimals;
      existing.sort_order = row.sort_order;
      await existing.save();
    } else {
      await Currency.create(row);
    }
  }
}

export async function ensurePaymentTestProduct(): Promise<void> {
  const rate = await ShippingRate.findOne({ where: { code: 'paytest' } });
  if (rate) {
    rate.name = 'Payment test';
    rate.amount = '0.00';
    rate.countries = 'ZZ';
    rate.sort_order = 99;
    await rate.save();
  } else {
    await ShippingRate.create({
      name: 'Payment test',
      code: 'paytest',
      amount: '0.00',
      countries: 'ZZ',
      sort_order: 99,
    });
  }

  const usd = await Currency.findByPk('USD');
  const usdPerHkd = Number(usd?.rate || '0.1282');
  const price = usdPerHkd > 0 ? (1 / usdPerHkd).toFixed(2) : '7.80';

  let product = await Product.findOne({ where: { handle: 'payment-test' } });
  if (!product) {
    product = await Product.create({
      title: 'Payment test',
      handle: 'payment-test',
      body_html: '<p>Staff-only card test of about US$1. This product is not shown on the shop.</p>',
      vendor: 'LUUX',
      product_type: 'Test',
      tags: '',
      published: false,
      featured: false,
    });
  } else {
    product.published = false;
    product.featured = false;
    await product.save();
  }

  const variant = await Variant.findOne({ where: { product_id: product.id } });
  if (!variant) {
    await Variant.create({
      product_id: product.id,
      title: 'Default Title',
      sku: 'PAYTEST',
      price,
      stock: 50,
    });
    return;
  }
  variant.price = price;
  variant.sku = variant.sku || 'PAYTEST';
  if (variant.stock < 1) variant.stock = 50;
  await variant.save();
}

const HK_SHIPPING_NAME = 'Hong Kong delivery (included in price) / 香港送貨（已包喺售價內）';
const HK_REMOTE_SHIPPING_NAME = 'Hong Kong remote area (quoted separately) / 香港偏遠送貨（另行報價）';
const WORLD_SHIPPING_NAME = 'Overseas delivery from HK$280 / 海外送貨由 HK$280 起';

export async function ensureShippingRates(): Promise<void> {
  const count = await ShippingRate.count();
  if (count > 0) return;
  await ShippingRate.bulkCreate([
    { name: HK_SHIPPING_NAME, code: 'hk', amount: '0.00', countries: 'HK', sort_order: 1 },
    { name: HK_REMOTE_SHIPPING_NAME, code: 'hk-remote', amount: '0.00', countries: 'HK', sort_order: 2 },
    { name: WORLD_SHIPPING_NAME, code: 'world', amount: '280.00', countries: '*', sort_order: 3 },
  ]);
}

export async function ensureShippingRateUpdates(): Promise<void> {
  const hk = await ShippingRate.findOne({ where: { code: 'hk' } });
  if (hk) {
    hk.name = HK_SHIPPING_NAME;
    hk.amount = '0.00';
    hk.countries = 'HK';
    await hk.save();
  }
  let remote = await ShippingRate.findOne({ where: { code: 'hk-remote' } });
  if (!remote) {
    await ShippingRate.create({
      name: HK_REMOTE_SHIPPING_NAME,
      code: 'hk-remote',
      amount: '0.00',
      countries: 'HK',
      sort_order: 2,
    });
  } else {
    remote.name = HK_REMOTE_SHIPPING_NAME;
    remote.amount = '0.00';
    remote.countries = 'HK';
    if (remote.sort_order < 2) remote.sort_order = 2;
    await remote.save();
  }
  const world = await ShippingRate.findOne({ where: { code: 'world' } });
  if (world) {
    world.name = WORLD_SHIPPING_NAME;
    world.countries = '*';
    if (world.sort_order < 3) world.sort_order = 3;
    await world.save();
  }
}

const SHIPPING_POLICY_HTML = `<h2>Hong Kong — standard areas</h2>
<p>Standard delivery within Hong Kong to non-remote addresses is included in the posted product price (HK$0 shipping at checkout). 香港標準地區送貨已包喺標示售價內（結帳顯示 HK$0 運費）。</p>
<p>Standard areas are Hong Kong Island, Kowloon, and the New Territories, except the remote locations listed below.</p>
<h2>Hong Kong — remote areas</h2>
<p>Remote Hong Kong addresses are not included in the product price. Checkout will not apply included shipping; delivery is quoted or charged separately after we review your address. 香港偏遠地址唔包喺售價內，運費會另行報價或收取。</p>
<p>Examples include outlying islands and areas such as Tung Chung, Discovery Bay, Chek Lap Kok, Lantau, and Ma Wan. This list is not exhaustive — we may quote other remote locations separately.</p>
<p>Stair carries, redelivery, and installation are also quoted separately where they apply. 樓梯搬運、重新派送及安裝可能另外報價。</p>
<h2>Overseas delivery</h2>
<p>Checkout shows a starting overseas shipping rate of HK$280. Larger, heavier, or fragile pieces are quoted after you place the order rather than at checkout. 海外訂單按結帳顯示 HK$280 起；超大、超重或易碎商品會喺落單後另行報價。</p>
<p>Customs and import charges are not included where they apply. 海關及入口稅（如適用）唔包括。</p>
<p>Questions: <a href="mailto:hello@luuxmart.com">hello@luuxmart.com</a> or +852 6898 8613.</p>`;

const ABOUT_NOTE =
  '<p class="about-note" style="margin:0 0 1.5rem;padding:0.9rem 1.1rem;background:#f3f7f5;border-left:4px solid #7A9E8F;font-weight:600;">All products on this website are replicas, not original products.</p>';
const ABOUT_NOTE_PREVIOUS = 'All of the problems on this website are about replicated products, not original products.';

const TRADE_REPLICA_NOTE_ZH =
  '<p class="about-note" style="margin:0 0 1.5rem;padding:0.9rem 1.1rem;background:#f3f7f5;border-left:4px solid #7A9E8F;font-weight:600;">請注意：本網站所有產品均為 replica（復刻）產品，並非原廠正品。</p>';

const TRADE_PAGE_HTML = `${ABOUT_NOTE}
<p>LUUX (luuxmart.com) is a Hong Kong-based online retailer of modern lighting and furniture, including pendant, ceiling, wall, floor and table lamps, and a round glass coffee table.</p>
<h2>What we can help with</h2>
<ul>
<li>Product specifications shown on each product page: materials, colours, finishes, sizes and light source.</li>
<li>Questions about a specific piece for a residential or commercial project.</li>
<li>Links to product pages you can share with clients.</li>
</ul>
<h2>How to enquire</h2>
<p>Email <a href="mailto:hello@luuxmart.com"><strong>hello@luuxmart.com</strong></a> with:</p>
<ol>
<li>Your name and studio</li>
<li>The product name(s) or link(s)</li>
<li>Quantity and preferred size / colour / finish, where the product offers options</li>
<li>Project location and target date, if known</li>
</ol>
<p>We will reply by email with the available product information.</p>
<h2>Browse</h2>
<ul>
<li><a href="/collections/lighting">Lighting</a></li>
<li><a href="/collections/furniture">Furniture</a></li>
</ul>
<hr style="margin:2.5rem 0;border:0;border-top:1px solid #e5e5e5;" />
<h2 lang="zh-HK">室內設計師查詢</h2>
<p lang="zh-HK">LUUX（luuxmart.com）係香港網上燈飾及傢俬零售商，產品包括吊燈、天花燈、壁燈、座地燈、枱燈，以及圓玻璃茶几。</p>
${TRADE_REPLICA_NOTE_ZH}
<p lang="zh-HK">如需產品規格（物料、顏色、表面處理、尺寸、光源），請電郵 <a href="mailto:hello@luuxmart.com"><strong>hello@luuxmart.com</strong></a>，並列明：</p>
<ol lang="zh-HK">
<li>姓名及設計公司</li>
<li>產品名稱或連結</li>
<li>數量，以及尺寸／顏色／表面處理（如產品有選擇）</li>
<li>項目地點及目標日期（如已知）</li>
</ol>
<p lang="zh-HK">我們會以電郵回覆現有的產品資料。</p>
<ul lang="zh-HK">
<li><a href="/collections/lighting">燈飾</a></li>
<li><a href="/collections/furniture">傢俬</a></li>
</ul>`;

export async function ensureDefaultPages(): Promise<void> {
  const pages = [
    {
      title: 'About Us',
      handle: 'about-us',
      kind: 'page' as const,
      body_html: `${ABOUT_NOTE}
<h2>Welcome to LUUX</h2>
<p>LUUX is your premier destination for high-quality lighting solutions that transform spaces into beautifully illuminated environments. We specialize in modern, elegant lighting products including ceiling lamps, wall lights, and carefully curated lighting accessories.</p>
<h3>Our Business</h3>
<p>We are a Hong Kong-based lighting retailer committed to bringing premium lighting products to customers worldwide. Our carefully selected collection features contemporary designs that blend functionality with aesthetic appeal, perfect for both residential and commercial spaces.</p>
<h3>Contact Us</h3>
<p><strong>Email:</strong> hello@luuxmart.com<br><strong>Phone:</strong> +852 6898 8613</p>`,
    },
    {
      title: 'Contact Us',
      handle: 'contact',
      kind: 'page' as const,
      body_html: '<p>Email hello@luuxmart.com or call +852 6898 8613. Use the form on this page to send a message.</p>',
    },
    {
      title: 'For Interior Designers',
      handle: 'trade',
      kind: 'page' as const,
      body_html: TRADE_PAGE_HTML,
    },
    {
      title: 'Privacy policy',
      handle: 'privacy-policy',
      kind: 'policy' as const,
      body_html:
        '<p>LUUX collects the name, email, address, and order details you provide so we can fulfil orders and answer enquiries. We do not sell personal data. Payment cards are processed by Stripe and are not stored on this site.</p>',
    },
    {
      title: 'Refund policy',
      handle: 'refund-policy',
      kind: 'policy' as const,
      body_html:
        '<p>Contact hello@luuxmart.com within 7 days of delivery if an item arrives damaged or incorrect. Made-to-order finishes may not be returnable. Approved refunds are sent to the original payment method.</p>',
    },
    {
      title: 'Terms of service',
      handle: 'terms-of-service',
      kind: 'policy' as const,
      body_html:
        '<p>Orders are an offer to buy. A contract is formed when payment is captured.</p><h3>Section 4 — Prices</h3><p>Prices are in Hong Kong dollars. Standard delivery within Hong Kong to non-remote addresses is included in the posted product price. Remote Hong Kong areas (including outlying islands and locations such as Tung Chung, Discovery Bay, Chek Lap Kok, Lantau, and Ma Wan) are not included; delivery there is quoted or charged separately. Overseas shipping is quoted from HK$280 as a starting rate at checkout; oversized or fragile pieces may be quoted after the order. Risk of loss passes on delivery to the carrier. Governing law is Hong Kong SAR.</p>',
    },
    {
      title: 'Shipping policy',
      handle: 'shipping-policy',
      kind: 'policy' as const,
      body_html: SHIPPING_POLICY_HTML,
    },
    {
      title: 'Cookie policy',
      handle: 'cookie-policy',
      kind: 'policy' as const,
      body_html: `<p>LUUX uses a login cookie so signed-in customers can see their orders. The cart, shipping choice, and currency are stored in this browser so checkout can finish. These are strictly necessary. The shop works the same if you choose Allow or Reject.</p>
<p>${NEXT_COOKIE_POLICY} Allow records consent for necessary cookies and for any non-essential cookies that may be added later. Reject records consent for necessary cookies only.</p>
<p>The choice is remembered for the network you used. The site stores a one-way hash of the IP address, not the address itself. A shared office or mobile network shares one choice. A different IP address is asked again.</p>`,
    },
  ];
  for (const page of pages) {
    const found = await Page.findOne({ where: { handle: page.handle } });
    if (!found) await Page.create(page);
  }

  const cookies = await Page.findOne({ where: { handle: 'cookie-policy' } });
  if (cookies && cookies.body_html.includes(PREVIOUS_COOKIE_POLICY)) {
    cookies.body_html = cookies.body_html.replace(PREVIOUS_COOKIE_POLICY, NEXT_COOKIE_POLICY);
    await cookies.save();
  }

  const about = await Page.findOne({ where: { handle: 'about-us' } });
  if (about && about.body_html.includes(ABOUT_NOTE_PREVIOUS)) {
    about.body_html = about.body_html.replace(ABOUT_NOTE_PREVIOUS, 'All products on this website are replicas, not original products.');
    await about.save();
  } else if (about && !about.body_html.includes('class="about-note"')) {
    about.body_html = `${ABOUT_NOTE}\n${about.body_html}`;
    await about.save();
  }

  const shippingPolicy = await Page.findOne({ where: { handle: 'shipping-policy' } });
  if (!shippingPolicy) {
    await Page.create({
      title: 'Shipping policy',
      handle: 'shipping-policy',
      kind: 'policy',
      body_html: SHIPPING_POLICY_HTML,
    });
  } else if (!shippingPolicy.body_html.includes('Tung Chung')) {
    shippingPolicy.body_html = SHIPPING_POLICY_HTML;
    await shippingPolicy.save();
  }

  const terms = await Page.findOne({ where: { handle: 'terms-of-service' } });
  if (terms) {
    const next = migrateTermsPolicyHtml(terms.body_html);
    if (next !== terms.body_html) {
      terms.body_html = next;
      await terms.save();
    }
  }

  const refundPolicy = await Page.findOne({ where: { handle: 'refund-policy' } });
  if (refundPolicy) {
    const next = migrateRefundPolicyHtml(refundPolicy.body_html);
    if (next !== refundPolicy.body_html) {
      refundPolicy.body_html = next;
      await refundPolicy.save();
    }
  }

  const privacyPolicy = await Page.findOne({ where: { handle: 'privacy-policy' } });
  if (privacyPolicy) {
    const next = migratePrivacyPolicyHtml(privacyPolicy.body_html);
    if (next !== privacyPolicy.body_html) {
      privacyPolicy.body_html = next;
      await privacyPolicy.save();
    }
  }

  const policyHandles = ['about-us', 'contact', 'cookie-policy', 'shipping-policy'] as const;
  for (const handle of policyHandles) {
    const row = await Page.findOne({ where: { handle } });
    if (!row) continue;
    const next = replaceLegacyContactEmail(row.body_html);
    if (next !== row.body_html) {
      row.body_html = next;
      await row.save();
    }
  }

  const contact = await Page.findOne({ where: { handle: 'contact' } });
  if (contact && contact.body_html.includes('Welcome to LUUX') && contact.body_html.includes('replica')) {
    contact.body_html = '<p>Email hello@luuxmart.com or call +852 6898 8613. Use the form on this page to send a message.</p>';
    await contact.save();
  }
  if (about) {
    let body = about.body_html;
    if (body.includes('Providing authentic, high-quality lighting products')) {
      body = body.replace(
        'Providing authentic, high-quality lighting products',
        'Offering carefully selected replica lighting designs'
      );
    }
    if (body.includes('authentic, high-quality')) {
      body = body.replace(/authentic, high-quality/gi, 'replica');
    }
    if (/secure and reliable shipping/i.test(body)) {
      body = body.replace(
        /Ensuring secure and reliable shipping[^.<]*/gi,
        'Delivery follows our shipping policy: standard Hong Kong delivery is included in the posted price where applicable; remote addresses are quoted separately'
      );
    }
    if (body !== about.body_html) {
      about.body_html = body;
      await about.save();
    }
  }
}

const SHOOTING_STAR_OLD_HANDLE =
  'italian-designer-table-lamp-led-crystal-eye-of-the-sky-free-shipping-egg-shaped-lamps-living-bedroom-decor-light-night-projector';
const SHOOTING_STAR_NEW_HANDLE =
  'italian-designer-table-lamp-led-crystal-eye-of-the-sky-egg-shaped-lamps-living-bedroom-decor-light-night-projector';

async function renameProductHandleById(
  id: number,
  oldHandle: string,
  newHandle: string,
): Promise<Product | null> {
  let product = await Product.findByPk(id);
  if (!product) {
    product = await Product.findOne({ where: { handle: oldHandle } });
  }
  if (!product) return null;
  if (product.handle === newHandle) return product;

  const conflict = await Product.findOne({ where: { handle: newHandle } });
  if (conflict && conflict.id !== product.id) {
    console.warn(`ensureProductCatalogMigrations: handle ${newHandle} already used by product ${conflict.id}`);
    return product;
  }

  product.handle = newHandle;
  await product.save();
  return product;
}

async function ensureEggTableLampCollection(): Promise<void> {
  const egg = await Product.findByPk(EGG_PRODUCT_ID);
  if (!egg) return;
  const existing = await ProductCollection.findOne({
    where: { product_id: EGG_PRODUCT_ID, collection_id: TABLE_LAMP_COLLECTION_ID },
  });
  if (!existing) {
    await ProductCollection.create({
      product_id: EGG_PRODUCT_ID,
      collection_id: TABLE_LAMP_COLLECTION_ID,
    });
  }
}

async function ensureCageEggContentMigrations(): Promise<void> {
  const cage = await Product.findByPk(45);
  if (cage) {
    const nextBody = migrateCageBodyHtml(cage.body_html);
    if (nextBody !== cage.body_html) {
      cage.body_html = nextBody;
      await cage.save();
    }
    const images = await ProductImage.findAll({ where: { product_id: cage.id } });
    for (const image of images) {
      const alt = image.alt || '';
      const nextAlt = stripCageDesignerNames(alt);
      if (nextAlt !== alt) {
        image.alt = nextAlt;
        await image.save();
      }
    }
  }

  const egg = await Product.findByPk(EGG_PRODUCT_ID);
  if (!egg) return;
  let eggChanged = false;
  const nextBody = migrateEggBodyHtml(egg.body_html);
  if (nextBody !== egg.body_html) {
    egg.body_html = nextBody;
    eggChanged = true;
  }
  const images = await ProductImage.findAll({ where: { product_id: egg.id } });
  for (const image of images) {
    const alt = image.alt || '';
    const nextAlt = stripEggDesignerNames(alt);
    if (nextAlt !== alt) {
      image.alt = nextAlt;
      await image.save();
    }
  }
  if (eggChanged) await egg.save();
}

async function ensureSpecListStyleMigration(): Promise<void> {
  const products = await Product.findAll({ attributes: ['id', 'body_html'] });
  for (const product of products) {
    const next = stripTrailingSpecListStyle(product.body_html);
    if (next !== product.body_html) {
      product.body_html = next;
      await product.save();
    }
  }
}

async function ensureCageEggImageRenames(): Promise<void> {
  for (const productId of [45, EGG_PRODUCT_ID]) {
    const images = await ProductImage.findAll({ where: { product_id: productId } });
    for (const image of images) {
      const nextSrc = nextProductImageSrc(image.src);
      if (!nextSrc || nextSrc === image.src) continue;
      const renamed = renameProductUploadIfPresent(image.src, nextSrc);
      if (!renamed) continue;
      image.src = nextSrc;
      await image.save();
    }
  }
}

async function ensureHomepageFeaturedMigrations(): Promise<void> {
  for (const id of UNFEATURE_PRODUCT_IDS) {
    const product = await Product.findByPk(id);
    if (!product || !product.featured) continue;
    product.featured = false;
    await product.save();
  }

  for (const id of FEATURE_PRODUCT_IDS) {
    const product = await Product.findByPk(id);
    if (!product || !product.published || product.featured) continue;
    if (product.handle.includes('-copy')) continue;
    product.featured = true;
    await product.save();
  }

  const site = await SiteSetting.findByPk(1);
  if (!site) return;
  const featuredProducts = await Product.findAll({
    where: { published: true, featured: true },
    attributes: ['handle'],
    order: [['id', 'ASC']],
  });
  const handles = featuredProducts.map((row) => row.handle);
  const current = parseFeaturedHandles(site.featured_handles);
  if (JSON.stringify(current) !== JSON.stringify(handles)) {
    site.featured_handles = JSON.stringify(handles);
    await site.save();
  }
}

export async function ensureCollectionParentColumn(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const table = await queryInterface.describeTable('collections').catch(() => null);
  if (!table) return;
  if (!table.parent_id) {
    await queryInterface.addColumn('collections', 'parent_id', {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      references: { model: 'collections', key: 'id' },
      onDelete: 'SET NULL',
      onUpdate: 'CASCADE',
    });
  }
}

export async function ensureCollectionHierarchySeed(): Promise<void> {
  const [lighting] = await Collection.findOrCreate({
    where: { handle: LIGHTING_PARENT_HANDLE },
    defaults: {
      title: LIGHTING_PARENT_TITLE,
      handle: LIGHTING_PARENT_HANDLE,
      description: '',
      image: '',
      sort_order: 0,
      published: true,
      parent_id: null,
    },
  });
  if (lighting.parent_id != null) {
    lighting.parent_id = null;
    await lighting.save();
  }
  if (lighting.title !== LIGHTING_PARENT_TITLE) {
    lighting.title = LIGHTING_PARENT_TITLE;
    await lighting.save();
  }

  const [furniture] = await Collection.findOrCreate({
    where: { handle: FURNITURE_PARENT_HANDLE },
    defaults: {
      title: FURNITURE_PARENT_TITLE,
      handle: FURNITURE_PARENT_HANDLE,
      description: '',
      image: '',
      sort_order: 100,
      published: false,
      parent_id: null,
    },
  });
  if (furniture.parent_id != null) {
    furniture.parent_id = null;
    await furniture.save();
  }
  if (furniture.title !== FURNITURE_PARENT_TITLE) {
    furniture.title = FURNITURE_PARENT_TITLE;
    await furniture.save();
  }

  for (const handle of LIGHTING_CHILD_HANDLES) {
    const child = await Collection.findOne({ where: { handle } });
    if (!child) continue;
    if (child.parent_id !== lighting.id) {
      child.parent_id = lighting.id;
      await child.save();
    }
  }

  for (const spec of FURNITURE_CHILD_SPECS) {
    const [child] = await Collection.findOrCreate({
      where: { handle: spec.handle },
      defaults: {
        title: spec.title,
        handle: spec.handle,
        description: '',
        image: '',
        sort_order: 0,
        published: false,
        parent_id: furniture.id,
      },
    });
    if (child.parent_id !== furniture.id) {
      child.parent_id = furniture.id;
      await child.save();
    }
    if (spec.handle === 'table' && child.title !== 'TABLE') {
      child.title = 'TABLE';
      await child.save();
    }
  }
}

export async function ensureProductCatalogMigrations(): Promise<void> {
  const shooting = await Product.findOne({ where: { handle: SHOOTING_STAR_OLD_HANDLE } });
  if (shooting) {
    shooting.handle = SHOOTING_STAR_NEW_HANDLE;
    await shooting.save();
  }
  const spaceship = await Product.findOne({ where: { title: { [Op.like]: '%Tension WIre%' } } });
  if (spaceship) {
    spaceship.title = spaceship.title.replace('Tension WIre', 'Tension Wire');
    await spaceship.save();
  }

  for (const row of PRODUCT_HANDLE_RENAMES_BY_ID) {
    await renameProductHandleById(row.id, row.oldHandle, row.newHandle);
  }

  await ensureSpecListStyleMigration();
  await ensureCageEggImageRenames();
  await ensureCageEggContentMigrations();
  await ensureEggTableLampCollection();
  await ensureHomepageFeaturedMigrations();
}

export async function ensureMarketingFinanceColumns(): Promise<void> {
  const queryInterface = sequelize.getQueryInterface();
  const variants = await queryInterface.describeTable('variants').catch(() => null);
  if (variants && !variants.cogs_hkd) {
    await queryInterface.addColumn('variants', 'cogs_hkd', { type: DataTypes.STRING, allowNull: false, defaultValue: '' });
  }
  const orders = await queryInterface.describeTable('orders').catch(() => null);
  if (orders && !orders.actual_shipping_cost) {
    await queryInterface.addColumn('orders', 'actual_shipping_cost', { type: DataTypes.STRING, allowNull: false, defaultValue: '' });
  }
}

export { Op };
