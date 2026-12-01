import React from 'react';
import {id,image,money,Field,Empty} from './ui';
import ReviewsList from './ReviewsList';

export default function ProductDetails({item,canReview=false,submit,user,language='en'}) {
 const translations={"Product not found":"उत्पाद नहीं मिला","It may have moved or been removed.":"यह उत्पाद हटा दिया गया हो सकता है।","← Back to the collection":"← उत्पादों पर वापस जाएँ","PURELY PICKED":"चुनिंदा उत्पाद","CURATED FOR YOU":"आपके लिए चुना गया","A GOOD THING, CHOSEN FOR YOU":"आपके लिए खास चयन","review":"समीक्षा","reviews":"समीक्षाएँ","Inclusive of all taxes":"सभी कर शामिल हैं","Currently out of stock":"अभी उपलब्ध नहीं है","QUANTITY":"मात्रा","Add to bag":"कार्ट में डालें","Out of stock":"स्टॉक में नहीं है","Checkout securely · Easy order tracking":"सुरक्षित चेकआउट · आसान ऑर्डर ट्रैकिंग","Thoughtfully selected":"ध्यान से चुना गया","Delivered to your door":"आपके घर तक डिलीवरी","FROM OUR COMMUNITY":"हमारे ग्राहकों से","Customer reviews":"ग्राहकों की समीक्षाएँ","What shoppers are saying about this item.":"इस उत्पाद के बारे में ग्राहकों की राय।","VERIFIED PURCHASE":"सत्यापित खरीदारी","Share your experience":"अपना अनुभव साझा करें","Your feedback helps other shoppers choose with confidence.":"आपकी राय दूसरे ग्राहकों को सही चुनाव करने में मदद करती है।","Rating (1–5)":"रेटिंग (1–5)","Your review":"आपकी समीक्षा","Photo (optional)":"फ़ोटो (वैकल्पिक)","Submit review":"समीक्षा भेजें"};
 const t=s=>language==='hi'?(translations[s]||s):s;
 const localized=(p,k)=>language==='hi'?(p?.[k+'Hi']||p?.[k]||''):(p?.[k]||'');
 if(!item)return <main className="section"><Empty title={t("Product not found")} copy={t("It may have moved or been removed.")} link="/product"/></main>;

 const stock=Number(item.stock??100);
 const reviewCount=item.reviews?.length||0;

 return <main className="detail detail-modern">
  <section className="detail-visual">
   <a className="back" href="/product">{t("← Back to the collection")}</a>
   <div className="detail-photo detail-photo-modern">
    {image(item)?<img src={image(item)} alt={localized(item,'name')}/>:<span>{t("PURELY PICKED")}</span>}
    <span className="detail-image-tag">{localized(item,'category')||t('CURATED FOR YOU')}</span>
   </div>
  </section>

  <section className="detail-info">
   <div className="detail-eyebrow">{t("A GOOD THING, CHOSEN FOR YOU")}</div>
   <h1>{localized(item,'name')}</h1>
   <a className="detail-rating" href="#reviews"><span aria-hidden="true">★</span><b>{Number(item.rating||0).toFixed(1)}</b><i>·</i><span>{reviewCount} {t(reviewCount===1?'review':'reviews')}</span></a>
   <div className="detail-price-row"><b className="detail-price">{money(item.price)}</b><span>{t("Inclusive of all taxes")}</span></div>
   <p className="detail-description">{localized(item,'description')}</p>

   <div className={`detail-stock-pill ${stock>0?'is-available':'is-sold-out'}`}>
    <span aria-hidden="true"/>{stock>0?(language==='hi'?`स्टॉक में · ${stock} उपलब्ध`:`In stock · ${stock} available`):t('Currently out of stock')}
   </div>

   <div className="detail-purchase-card">
    <form action={`/product/${id(item)}/cart`} method="post" onSubmit={submit} className="buy-form buy-form-modern">
     <Field label={t("QUANTITY")} name="quantity" type="number" defaultValue="1" min="1" max={stock||1}/>
     <button className="btn primary" disabled={stock<1}>{stock>0?<>{t("Add to bag")} <b>↗</b></>:t('Out of stock')}</button>
    </form>
    <div className="detail-purchase-note"><span>✓</span>{t('Checkout securely · Easy order tracking')}</div>
   </div>

   <div className="detail-promises"><span><b>✦</b>{t('Thoughtfully selected')}</span><span><b>↗</b>{t('Delivered to your door')}</span></div>
  </section>

  <section className="product-reviews detail-reviews" id="reviews">
   <div className="reviews-heading"><div><small>{t("FROM OUR COMMUNITY")}</small><h2>{t("Customer reviews")}</h2><p>{t("What shoppers are saying about this item.")}</p></div><span>{reviewCount} {t(reviewCount===1?'review':'reviews')}</span></div>
   <ReviewsList reviews={item.reviews||[]} user={user} productId={id(item)} submit={submit}/>
  </section>

  {canReview&&<form action={`/users/${id(item)}/reviews`} method="post" encType="multipart/form-data" onSubmit={submit} className="panel form-stack review-form detail-review-form">
   <div><small>{t("VERIFIED PURCHASE")}</small><h3>{t("Share your experience")}</h3><p>{t("Your feedback helps other shoppers choose with confidence.")}</p></div>
   <Field label={t("Rating (1–5)")} name="review[rating]" type="number" defaultValue="5" min="1" max="5"/>
   <Field label={t("Your review")} name="review[comment]" required/>
   <Field label={t("Photo (optional)")} name="image" type="file"/>
   <button className="btn primary">{t("Submit review")} <b>↗</b></button>
  </form>}
 </main>;
}
