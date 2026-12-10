const demoForm=document.querySelector('#demo-form');
if(demoForm){
  const status=document.querySelector('#demo-status');
  const button=demoForm.querySelector('[type="submit"]');
  let requestId=null;
  demoForm.addEventListener('input',()=>{requestId=null;});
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
  demoForm.addEventListener('submit',async e=>{
    e.preventDefault();
    if(button.disabled)return;
    clearErrors();
    for(const key of fields)demoForm.elements[key].value=demoForm.elements[key].value.trim();
    if(!demoForm.reportValidity())return;
    const digits=demoForm.elements.phone.value.replace(/\D/g,'');
    if(digits.length<7||digits.length>15){const phone=demoForm.elements.phone;phone.setAttribute('aria-invalid','true');document.querySelector('#demo-phone-error').textContent='Enter a phone number with 7–15 digits.';phone.focus();return;}
    const values=Object.fromEntries(new FormData(demoForm));
    requestId ||= crypto.randomUUID();
    values.requestId=requestId;
    button.disabled=true;button.textContent='Sending…';status.textContent='';status.removeAttribute('data-error');
    try {
      const response=await fetch('/api/demo',{method:'POST',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(values),signal:AbortSignal.timeout(35_000)});
      let result;
      try {result=await response.json();} catch {throw new Error('Delivery could not be confirmed.');}
      if(!response.ok||result.ok!==true){
        for(const name of fields)if(result.errors?.[name]){demoForm.elements[name].setAttribute('aria-invalid','true');document.querySelector(`#demo-${name}-error`).textContent=result.errors[name];}
        throw new Error(result.message||'Delivery could not be confirmed.');
      }
      demoForm.reset();requestId=null;updateDraft();status.textContent=result.message;status.focus();
    } catch(error) {
      status.setAttribute('data-error','true');status.textContent=(error.name==='TimeoutError'?'Sending timed out.':error.message)+' Your request is still here. Use the email or copy option below.';updateDraft();status.focus();
    } finally {button.disabled=false;button.textContent='Send request';}
  });
}
