'use strict';
const form=document.getElementById('booking');
form.addEventListener('submit',event=>{event.preventDefault();document.getElementById('receipt').textContent='Local preview accepted. No information was sent or stored.';});
document.getElementById('help').addEventListener('click',()=>{document.getElementById('help-text').textContent='Choose a service and enter fictional values only.';});
