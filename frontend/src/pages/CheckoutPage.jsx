import React,{useState} from 'react';
import {money,Intro} from './ui';

export default function CheckoutPage({data={},language='en'}) {
 const translations={"Payment Session":"भुगतान सत्र","Enter demo card details to complete your order.":"ऑर्डर पूरा करने के लिए डेमो कार्ड की जानकारी भरें।","ORDER SUMMARY":"ऑर्डर का सारांश","Items subtotal":"उत्पादों का कुल मूल्य","Delivery":"डिलीवरी","Free":"मुफ़्त","Final order total":"ऑर्डर की अंतिम राशि","Cardholder Name":"कार्डधारक का नाम","Name on card":"कार्ड पर नाम","Card Number":"कार्ड नंबर","Expiry Date":"समाप्ति तिथि","Demo only: use fake details. These card fields stay in this page and are not saved or sent to a payment provider.":"केवल डेमो: नकली जानकारी भरें। कार्ड की जानकारी इस पेज पर ही रहती है और किसी भुगतान सेवा को नहीं भेजी जाती।","Processing payment…":"भुगतान प्रक्रिया जारी है…","Please enter the cardholder name.":"कार्डधारक का नाम भरें।","Please enter a 16-digit demo card number.":"16 अंकों का डेमो कार्ड नंबर भरें।","Enter expiry date as MM/YY.":"समाप्ति तिथि MM/YY में भरें।","Please enter a 3-digit CVV.":"3 अंकों का CVV भरें।"};
 const t=s=>language==='hi'?(translations[s]||s):s;
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 const [cardholderName,setCardholderName]=useState(''),[cardNumber,setCardNumber]=useState(''),[expiryDate,setExpiryDate]=useState(''),[cvv,setCvv]=useState('');
 const deliveryCharge=Number(data.deliveryCharge)||0,discountAmount=Number(data.discountAmount)||0,discountPercent=Number(data.discountPercent)||0,total=Number(data.orderTotal??(Number(data.totalProductsPrice||0)-discountAmount+deliveryCharge));
 async function makePayment(event){
  event.preventDefault();
  event.currentTarget.classList.add('was-validated');
  if(busy)return;
  const digits=cardNumber.replace(/\D/g,'');
  const month=Number(expiryDate.slice(0,2));
  if(!cardholderName.trim()){setError('Please enter the cardholder name.');return}
  if(digits.length!==16){setError('Please enter a 16-digit demo card number.');return}
  if(!/^\d{2}\/\d{2}$/.test(expiryDate)||month<1||month>12){setError('Enter expiry date as MM/YY.');return}
  if(!/^\d{3}$/.test(cvv)){setError('Please enter a 3-digit CVV.');return}
  setBusy(true);setError('');
  try{
   const sessionResponse=await fetch('/product/cart/payment-session',{method:'POST',credentials:'same-origin',headers:{Accept:'application/json'}});
   const session=await sessionResponse.json();
   if(!sessionResponse.ok)throw new Error(session.error||'Could not start checkout. Please try again.');
   await new Promise(resolve=>setTimeout(resolve,2500));
   const paymentResponse=await fetch('/product/cart/payment/complete',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json',Accept:'application/json'},body:JSON.stringify({demoSessionId:session.demoSessionId,cardholderName:cardholderName.trim()})});
   const result=await paymentResponse.json();
   if(!paymentResponse.ok)throw new Error(result.error||'Could not complete the demo payment. Your cart is still available.');
   const destination=result.redirect||'/orders/ordered';
   window.history.pushState({},'',destination);
   window.dispatchEvent(new PopStateEvent('popstate'));
  }catch(cause){setError(cause.message||'Could not complete checkout. Please try again.');setBusy(false)}
 }
 function formatCardNumber(value){setCardNumber(value.replace(/\D/g,'').slice(0,16).replace(/(\d{4})(?=\d)/g,'$1 '))}
 function formatExpiry(value){const digits=value.replace(/\D/g,'').slice(0,4);setExpiryDate(digits.length>2?`${digits.slice(0,2)}/${digits.slice(2)}`:digits)}
 return <main className="section checkout-page"><Intro title={t("Payment Session")} copy={t("Enter demo card details to complete your order.")}/><div className="fake-card-layout"><div className="fake-card-art"><img src="/images/card_img.png" alt="Illustration of a payment card"/><div className="fake-card-total"><small>{t("ORDER SUMMARY")}</small><div className="checkout-total-row"><span>{t("Items subtotal")}</span><b>{money(data.totalProductsPrice)}</b></div>{discountPercent>0&&<div className="checkout-total-row checkout-discount"><span>{language==='hi'?'कई उत्पादों पर छूट':'Multi-item offer'} ({discountPercent}%)</span><b>−{money(discountAmount)}</b></div>}<div className="checkout-total-row"><span>{t("Delivery")}</span><b>{deliveryCharge?money(deliveryCharge):t('Free')}</b></div><strong>{money(total)}</strong><span>{t("Final order total")}</span></div></div><section className="fake-card-panel"><form className="fake-card-form" onSubmit={makePayment} noValidate><div className="fake-card-field"><label htmlFor="cardholder-name">{t("Cardholder Name")}</label><input id="cardholder-name" type="text" autoComplete="off" maxLength={80} placeholder={t("Name on card")} required value={cardholderName} onChange={event=>setCardholderName(event.target.value)} disabled={busy}/></div><div className="fake-card-field"><label htmlFor="card-number">{t("Card Number")}</label><input id="card-number" type="text" inputMode="numeric" autoComplete="off" maxLength={19} placeholder="0000 0000 0000 0000" required value={cardNumber} onChange={event=>formatCardNumber(event.target.value)} disabled={busy}/></div><div className="fake-card-row"><div className="fake-card-field"><label htmlFor="expiry-date">{t("Expiry Date")}</label><input id="expiry-date" type="text" inputMode="numeric" autoComplete="off" maxLength={5} placeholder="MM/YY" required value={expiryDate} onChange={event=>formatExpiry(event.target.value)} disabled={busy}/></div><div className="fake-card-field"><label htmlFor="cvv">CVV</label><input id="cvv" type="password" inputMode="numeric" autoComplete="off" maxLength={3} placeholder="123" required value={cvv} onChange={event=>setCvv(event.target.value.replace(/\D/g,'').slice(0,3))} disabled={busy}/></div></div><p className="fake-card-disclaimer">{t("Demo only: use fake details. These card fields stay in this page and are not saved or sent to a payment provider.")}</p>{error&&<p className="payment-error" role="alert">{t(error)}</p>}<button type="submit" className="btn primary wide" disabled={busy}>{busy?t('Processing payment…'):`${language==='hi'?'अभी भुगतान करें':'Pay Now'} · ${money(total)}`}</button></form></section></div></main>;
}
