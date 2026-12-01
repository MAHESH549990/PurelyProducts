import React from 'react';
export function EmptyCartMessage({language='en'}) {
 const hi=language==='hi';
 return <section className="helpful-empty" aria-labelledby="empty-cart-title">
 <div className="empty-art" aria-hidden="true">🛍️</div><small>{hi?'नई खरीदारी की शुरुआत':'A LITTLE ROOM FOR GOOD THINGS'}</small>
 <h2 id="empty-cart-title">{hi?'आपका कार्ट आपकी पसंद का इंतज़ार कर रहा है!':'Your next favourite is waiting.'}</h2>
 <p>{hi?'रोज़मर्रा की ज़रूरतों से लेकर खास चीज़ों तक, अपनी पसंद के उत्पाद खोजें।':'Discover everyday essentials and thoughtful finds. Add something you love and we’ll keep it here for checkout.'}</p>
 <a className="btn primary" href="/product">{hi?'खरीदारी शुरू करें':'Discover products'} ↗</a>
 <div className="empty-benefits"><span>{hi?'₹299 से मुफ़्त डिलीवरी':'Free delivery from ₹299'}</span><span>{hi?'2 उत्पादों पर 5% छूट':'5% off from 2 items'}</span><span>{hi?'आसान ऑर्डर ट्रैकिंग':'Easy order tracking'}</span></div></section>;
}
export default function EmptyCartPage({language='en'}) {return <main className="section empty-cart-page"><EmptyCartMessage language={language}/></main>;}
