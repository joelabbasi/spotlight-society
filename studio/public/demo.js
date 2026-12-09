const demoForm=document.querySelector('#demo-form');
if(demoForm){
  const status=document.querySelector('#demo-status');
  const fields=['email','phone','details'];
  const draft=document.querySelector('#demo-email-draft');
  const copyStatus=document.querySelector('#demo-copy-status');
  function requestText(){return `Project request for Spotlight Society\n\nEmail: ${demoForm.elements.email.value.trim()}\nPhone: ${demoForm.elements.phone.value.trim()}\n\n${demoForm.elements.details.value.trim()}`;}
  function updateDraft(){draft.href=`mailto:joe@spotlightsociety.org?subject=${encodeURIComponent('Project request — Spotlight Society')}&body=${encodeURIComponent(requestText())}`;}
  demoForm.addEventListener('input',updateDraft);
  draft.addEventListener('click',updateDraft);
  document.querySelector('#demo-copy-request').addEventListener('click',async()=>{
    try{await navigator.clipboard.writeText(`Send to: joe@spotlightsociety.org\n\n${requestText()}`);copyStatus.textContent='Request copied. Paste it into your email app and send it to joe@spotlightsociety.org.';}
    catch{copyStatus.textContent='Select and copy your request details, then email joe@spotlightsociety.org.';}
  });
  function clearErrors(){for(const name of fields){demoForm.elements[name].removeAttribute('aria-invalid');document.querySelector(`#demo-${name}-error`).textContent='';}}
  demoForm.addEventListener('input',e=>{if(fields.includes(e.target.name)){e.target.removeAttribute('aria-invalid');document.querySelector(`#demo-${e.target.name}-error`).textContent='';}});
  if(new URLSearchParams(location.search).get('request')==='received'){
    status.textContent='Your request was submitted. We’ll be in touch to arrange a conversation.';
    status.focus();
  }
  demoForm.addEventListener('submit',e=>{
    clearErrors();
    for(const key of fields)demoForm.elements[key].value=demoForm.elements[key].value.trim();
    if(!demoForm.reportValidity()){e.preventDefault();return;}
    const digits=demoForm.elements.phone.value.replace(/\D/g,'');
    if(digits.length<7||digits.length>15){e.preventDefault();const phone=demoForm.elements.phone;phone.setAttribute('aria-invalid','true');document.querySelector('#demo-phone-error').textContent='Enter a phone number with 7–15 digits.';phone.focus();return;}
    if(demoForm.elements._honey.value){e.preventDefault();status.textContent='Please reload the page and try again.';status.setAttribute('data-error','true');status.focus();return;}
    status.removeAttribute('data-error');
    status.textContent='Continue through secure verification to finish sending your request.';
    // Allow normal browser POST. The provider handles verification and delivery;
    // never display success before its return to the confirmation URL.
  });
}
